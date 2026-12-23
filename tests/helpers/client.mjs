// A small HTTP client that behaves like one browser profile: it keeps cookies and sends an Origin.
import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import { OPERATOR_CODE } from './server.mjs';
import { SoftAuthenticator } from './soft-authenticator.mjs';

/** A different made-up network address for each client, so tests do not share sign-up budgets by accident. */
export const testAddress = () => `10.${randomInt(1, 250)}.${randomInt(1, 250)}.${randomInt(1, 250)}`;

export class Browser {
  constructor(server, { origin, address } = {}) {
    this.api = server.apiOrigin;
    this.origin = origin === undefined ? server.siteOrigin : origin; // null = send no Origin header
    this.cookies = new Map();
    this.address = address ?? testAddress();
    /** "family.child" once a child is signed in here; sent with every change, as the site does. */
    this.as = null;
  }

  headersFor(method, headers = {}) {
    const h = { ...headers };
    if (this.origin !== null) h.origin = this.origin;
    if (this.cookies.size) h.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    if (this.as && method !== 'GET' && h['x-gek-for'] === undefined) h['x-gek-for'] = this.as;
    if (h['x-gek-for'] === null) delete h['x-gek-for'];
    return h;
  }

  keepCookies(lines) {
    for (const line of lines) {
      const [pair, ...attrs] = line.split(';').map((s) => s.trim());
      const eq = pair.indexOf('=');
      const name = pair.slice(0, eq);
      const value = pair.slice(eq + 1);
      const maxAge = attrs.find((a) => a.toLowerCase().startsWith('max-age='));
      if (value === '' || (maxAge && Number(maxAge.split('=')[1]) <= 0)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  async request(method, path, body, { headers = {}, rawBody } = {}) {
    const h = this.headersFor(method, { 'x-test-address': this.address, ...headers });
    let payload;
    if (rawBody !== undefined) payload = rawBody;
    else if (body !== undefined) { payload = JSON.stringify(body); h['content-type'] ??= 'application/json'; }
    const res = await fetch(`${this.api}${path}`, { method, headers: h, body: payload });
    this.keepCookies(res.headers.getSetCookie());
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    return { status: res.status, json, headers: res.headers, setCookie: res.headers.getSetCookie() };
  }

  get(path, opts) { return this.request('GET', path, undefined, opts); }
  post(path, body = {}, opts) { return this.request('POST', path, body, opts); }
  put(path, body, opts) { return this.request('PUT', path, body, opts); }
  delete(path, opts) { return this.request('DELETE', path, undefined, opts); }
}

// A set-up step that does not get 200 is a failed expectation like any other, so it is asserted.
const ok = (res, what) => { assert.equal(res.status, 200, `${what} ${res.status} ${JSON.stringify(res.json)}`); return res; };
const sameServer = (browser) => new browser.constructor(browser.db ?? { apiOrigin: browser.api, siteOrigin: browser.origin }, browser.clock ?? undefined);

/** Create the operator with the one-time code. Returns { passkey, recoveryCode }; `browser` is left signed in as the operator. */
export async function setupOperator(browser, passkey = new SoftAuthenticator(), code = OPERATOR_CODE) {
  const begin = ok(await browser.post('/api/operator/setup/begin', { setupCode: code }), 'operator setup/begin');
  const credential = await passkey.create(begin.json.publicKey, browser.origin);
  const finish = ok(await browser.post('/api/operator/setup/finish', { challengeId: begin.json.challengeId, credential }), 'operator setup/finish');
  return { passkey, recoveryCode: finish.json.recoveryCode };
}

export async function operatorLogin(browser, passkey, tamper) {
  const begin = ok(await browser.post('/api/operator/login/begin'), 'operator login/begin');
  const credential = await passkey.get(begin.json.publicKey, browser.origin, tamper);
  return browser.post('/api/operator/login/finish', { challengeId: begin.json.challengeId, credential });
}

/** Make sure families can sign up on this server: create the operator if needed and turn sign-up on. */
export async function openSignup(browser) {
  const state = (await browser.get('/api/session')).json;
  if (state.signupOpen) return null;
  if (state.operatorSetUp) throw new Error('sign-up is off and the operator already exists; turn it on with the operator in this test');
  const desk = sameServer(browser);
  const operator = await setupOperator(desk);
  ok(await desk.put('/api/operator/signup', { open: true }), 'operator signup on');
  await desk.post('/api/logout', { operator: true });
  return operator;
}

/** Sign up a new family, as its parent, and add its children. Returns the recovery code; ids are kept on the browser. */
export async function signUp(browser, authenticator, { children = ['Test Student'] } = {}) {
  const begin = ok(await browser.post('/api/signup/begin'), 'signup/begin');
  const credential = await authenticator.create(begin.json.publicKey, browser.origin);
  const finish = ok(await browser.post('/api/signup/finish', { challengeId: begin.json.challengeId, credential }), 'signup/finish');
  browser.children = [];
  for (const displayName of children) browser.children.push(ok(await browser.post('/api/parent/children', { displayName }), 'add child').json.id);
  [browser.childId] = browser.children;
  browser.familyId = (await browser.get('/api/parent/me')).json.family;
  return finish.json.recoveryCode;
}

/**
 * Another family on the same server, with a child, an approved computer, pictures, and a child
 * signed in. The older checks were written for one family alone; with this family present they
 * must still pass (docs/FAMILY_TRACK.md check X12), so the helpers below add one unless told not to.
 */
export async function bystanderFamily(browser) {
  const parent = sameServer(browser);
  await signUp(parent, new SoftAuthenticator(), { children: ['Bystander child'] });
  await approveAndSetPictures(parent, 'Bystander laptop');
  const child = sameServer(browser);
  child.cookies.set('gek_d', parent.cookies.get('gek_d'));
  child.childId = parent.childId;
  const res = await studentLogin(child, parent.childId);
  assert.equal(res.status, 200, `bystander sign-in ${res.status}`);
  return { parent, child };
}

/** A new family with one child, on a server where nobody has set anything up yet. Returns the recovery code. */
export async function setupFamily(browser, authenticator, { studentName = 'Test Student', children, bystander = true } = {}) {
  await openSignup(browser);
  if (bystander) await bystanderFamily(browser);
  return signUp(browser, authenticator, { children: children ?? [studentName] });
}

/** Sign in as the parent with a passkey. Returns the final response. `legacy` uses the older-passkey path. */
export async function parentLogin(browser, authenticator, tamper, { legacy = false } = {}) {
  const begin = await browser.post('/api/parent/login/begin', legacy ? { legacy: true } : {});
  assert.equal(begin.status, 200, `login/begin ${begin.status} ${JSON.stringify(begin.json)}`);
  const credential = await authenticator.get(begin.json.publicKey, browser.origin, tamper);
  return browser.post('/api/parent/login/finish', { challengeId: begin.json.challengeId, credential });
}

/** A site that is not this one: requests said to come from it must be refused. */
export const FOREIGN_ORIGIN = 'https://evil.example';
export const PICTURES = ['sun', 'cat', 'rocket', 'apple'];
export const WRONG_PICTURES = ['sun', 'cat', 'rocket', 'dog'];

const firstChild = async (browser) => browser.childId ?? (await browser.get('/api/parent/me')).json.children[0].id;

/** Parent (already signed in on `browser`) approves this browser as a computer and sets every child's pictures. */
export async function approveAndSetPictures(browser, label = 'Test laptop') {
  const approve = await browser.post('/api/parent/devices/approve', { label });
  assert.equal(approve.status, 200, `approve ${approve.status} ${JSON.stringify(approve.json)}`);
  const { children } = (await browser.get('/api/parent/me')).json;
  for (const child of children) ok(await browser.put(`/api/parent/children/${child.id}`, { pictures: PICTURES }), 'set pictures');
  return approve.json.id;
}

/** A child signs in on this (approved) browser. Remembers who, so later changes say who they are for. */
export async function studentLogin(browser, childId, pictures = PICTURES) {
  const res = await browser.post('/api/student/login', { childId, pictures });
  if (res.status === 200) browser.as = `${res.json.family}.${res.json.child}`;
  return res;
}

export { firstChild };
