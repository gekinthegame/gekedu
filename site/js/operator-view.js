// The operator's screens: setting the operator up, signing in, getting back in with the recovery
// code, and the operator's own page. The operator runs the service, belongs to no family, and sees
// no family's records. Moved out of app.js unchanged in behaviour; app.js routes here.
import { api } from './api.js';
import { h, show, when, act } from './ui.js';
import { notOverLink } from './home-link.js';
import { operatorLibraryCard } from './studio.js';
import { operatorLessonsCard } from './lessons.js';
import { operatorGamesCard } from './games.js';
import { createPasskey, usePasskey } from './passkey.js';
import { now, watch, stopWatching, putAway, bringingCode, endSignIn } from './idle.js';
import { operatorBillingCard } from './billing.js';

/** The first visit: the one-time setup code makes the operator's passkey. */
function setUpScreen({ error, newCode, noPasskeys }) {
  const code = h('input', { type: 'password', id: 'operator-code', autocomplete: 'off', required: true });
  const button = h('button', { id: 'operator-setup', type: 'submit' }, 'Create the operator passkey');
  return show(
    h('h1', {}, 'Set up the operator'),
    h('form', {
      class: 'card',
      onsubmit: (e) => {
        e.preventDefault();
        act(button, error, async () => {
          const begin = await api('POST', '/api/operator/setup/begin', { setupCode: code.value });
          const credential = await createPasskey(begin.publicKey);
          const sentAt = now();
          const done = await api('POST', '/api/operator/setup/finish', { challengeId: begin.challengeId, credential });
          newCode('operator', done, sentAt, 'The operator is set up', { note: "This code is the operator's own. It is separate from any family's recovery code." });
        });
      },
    },
    h('p', {}, 'The operator runs this service: it decides whether new families may sign up. It is a separate account from any family and cannot see any family’s children or records.'),
    h('label', { for: 'operator-code' }, 'One-time setup code'), code,
    h('p', { class: 'muted' }, 'Shown in the terminal where the server was started. It works once and for 15 minutes; restart the server for a new one.'),
    h('p', {}, button), error, noPasskeys()),
  );
}

/** After the recovery code was accepted: a new passkey finishes the way back in. */
function newPasskeyScreen({ error, signOut, newPasskey, newCode }) {
  return show(
    h('h1', {}, 'Create a new operator passkey'),
    h('div', { class: 'card' },
      h('p', {}, "The operator's recovery code was accepted. Create a new passkey to finish. You will get a new recovery code."),
      h('button', { id: 'operator-new-passkey', onclick: (e) => act(e.currentTarget, error, async () => { const { done, sentAt } = await newPasskey('Recovery passkey'); newCode('operator', done, sentAt, 'The operator is back in'); }) }, 'Create new passkey'),
      h('button', { class: 'plain', id: 'operator-cancel', onclick: signOut }, 'Cancel'),
      error),
  );
}

/** Nobody is signed in as the operator. */
function signInScreen({ error, render }) {
  const recovery = h('input', { type: 'text', id: 'operator-recovery-input', autocomplete: 'off', spellcheck: 'false' });
  const recoverButton = h('button', { class: 'plain', id: 'operator-recovery-submit', type: 'submit' }, 'Use recovery code');
  return show(
    h('h1', {}, 'Operator sign-in'),
    h('div', { class: 'card' },
      h('button', {
        id: 'operator-signin',
        onclick: (e) => act(e.currentTarget, error, async () => {
          const begin = await api('POST', '/api/operator/login/begin');
          await api('POST', '/api/operator/login/finish', { challengeId: begin.challengeId, credential: await usePasskey(begin.publicKey) });
          await render();
        }),
      }, 'Sign in with the operator passkey'),
      error),
    h('form', {
      class: 'card',
      onsubmit: (e) => { e.preventDefault(); act(recoverButton, error, async () => { await api('POST', '/api/operator/recover', { recoveryCode: recovery.value }); await render(); }); },
    },
    h('h2', {}, 'Lost the operator passkey?'),
    h('label', { for: 'operator-recovery-input' }, "Operator's recovery code"), recovery,
    h('p', {}, recoverButton)),
    h('p', { class: 'muted' }, h('a', { href: '#/parent' }, 'Parent sign-in')),
  );
}

/** The operator's own page. */
async function operatorHome({ error, render, signOut, newPasskey, recoveryCodeScreen }) {
  // The lessons card and the games card read the same list: it is asked for once.
  const lessonList = api('GET', '/api/operator/lessons');
  const [data, library, newLessons, games] = await Promise.all([api('GET', '/api/operator/overview'), operatorLibraryCard(render), operatorLessonsCard(render, lessonList), operatorGamesCard(render, lessonList)]);
  const { signup } = data;
  const setSignup = (open) => (e) => act(e.currentTarget, error, async () => { await api('PUT', '/api/operator/signup', { open }); await render(); });
  return show(
    h('div', { class: 'row spread' },
      h('h1', { id: 'operator-title' }, 'Operator'),
      h('button', { class: 'plain', id: 'operator-logout', onclick: signOut }, 'Sign out')),
    error,
    h('section', { class: 'card' },
      h('h2', {}, 'Families'),
      h('p', {}, 'Families with an account: ', h('strong', { id: 'family-count' }, String(data.families))),
      h('p', { class: 'muted' }, 'The operator can see how many families there are, and nothing else about them: no names, children, lessons, answers, or records.')),
    operatorBillingCard(data.billing),
    library,
    newLessons,
    games,
    h('section', { class: 'card' },
      h('h2', {}, 'New family sign-up'),
      h('p', { id: 'signup-state', class: signup.open ? 'ok' : 'error' }, signup.open ? 'Sign-up is ON: anyone who can reach this site can create a family account.' : 'Sign-up is OFF: nobody can create a family account.'),
      signup.deployment !== 'allowed' ? h('p', { class: 'error', id: 'signup-deployment' }, 'This installation is set not to allow sign-up at all. The switch below has no effect until that setting is changed where the service is run.') : null,
      signup.switchedOn
        ? h('button', { id: 'signup-off', onclick: setSignup(false) }, 'Turn sign-up off')
        : h('button', { id: 'signup-on', onclick: setSignup(true) }, 'Turn sign-up on'),
      h('p', { class: 'muted' }, `Limits: ${signup.limits.familiesPerAddressPerDay} new families a day from one network address, ${signup.limits.familiesPerDay} a day in all.`)),
    h('section', { class: 'card' },
      h('h2', {}, 'Operator passkeys'),
      h('ul', { class: 'list', id: 'operator-passkeys' }, data.passkeys.map((p) => h('li', {},
        h('span', {}, p.label, h('span', { class: 'muted' }, ` — added ${when(p.createdAt)}`)),
        h('button', { class: 'plain small', disabled: data.passkeys.length < 2, onclick: (e) => act(e.currentTarget, error, async () => { await api('DELETE', `/api/operator/passkeys/${encodeURIComponent(p.id)}`); await render(); }) }, 'Remove')))),
      h('button', { class: 'plain', id: 'operator-add-passkey', onclick: (e) => act(e.currentTarget, error, async () => { await newPasskey(`Operator passkey ${data.passkeys.length + 1}`); await render(); }) }, 'Add a passkey')),
    h('section', { class: 'card' },
      h('h2', {}, "Operator's recovery code"),
      h('p', {}, `Created ${when(data.recoveryCodeCreatedAt)}. It is not shown again.`),
      h('button', { class: 'plain', id: 'operator-rotate', onclick: (e) => act(e.currentTarget, error, async () => { const r = await bringingCode(api('POST', '/api/operator/recovery-code/rotate')); recoveryCodeScreen(r.recoveryCode, "New operator recovery code"); }) }, 'Replace recovery code')),
  );
}

/**
 * @param {() => Promise<void>} render draws the page again from the current state
 * @param {(code: string, title: string, options?: { note?: string }) => void} recoveryCodeScreen shows a new recovery code once
 * @param {(who: 'operator', done: object, sentAt: number, title: string, options?: { note?: string }) => void} newCode the same for a reply that also signed the operator in
 * @param {(who: 'operator', session: string) => Promise<'open' | 'passkey' | 'again'>} wayIn whether this page may show that sign-in's screen
 * @param {() => (Node | null)} noPasskeys a line saying this browser has no passkeys, when it has none
 */
export async function operatorView(tools) {
  const { render } = tools;
  const askedAt = now();
  const session = await api('GET', '/api/session');
  const error = h('p', { class: 'error', id: 'operator-error', role: 'alert' });
  const signOut = (e) => act(e.currentTarget, error, async () => { await endSignIn('operator', session.operatorSessionId); putAway(); await render(); });
  const newPasskey = async (label) => {
    const begin = await api('POST', '/api/operator/passkeys/begin');
    const credential = await createPasskey(begin.publicKey);
    const sentAt = now();
    return { sentAt, done: await api('POST', '/api/operator/passkeys/finish', { challengeId: begin.challengeId, credential, label }) };
  };
  const ctx = { ...tools, error, signOut, newPasskey };
  if (session.operator === 'operator') {
    const way = await tools.wayIn('operator', session.operatorSessionId);
    if (way === 'again') return operatorView(tools);
    if (way === 'passkey') return signInScreen(ctx);
    // Too late already: the page was cleared and says so.
    if (!watch('operator', { sessionId: session.operatorSessionId, idle: session.operatorIdle }, askedAt)) return null;
    return operatorHome(ctx);
  }
  stopWatching();
  if (session.homeLink === 'link') return show(...notOverLink());
  if (!session.operatorSetUp) return setUpScreen(ctx);
  if (session.operator === 'operator-recovery') return newPasskeyScreen(ctx);
  return signInScreen(ctx);
}
