// Calls the full API handler directly with a chosen database, so a test can pause one request at an
// exact point and run another in the gap. Used for timing cases the HTTP tests cannot reach, because
// the local server finishes each request's database work before starting the next.
import path from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { ROOT } from '../../tools/check-publishable.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { validateConfig } from '../../api/src/config.js';
import { handle } from '../../api/src/app.js';
import { Browser } from './client.mjs';

export const config = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed', ALLOW_TEST_PACKS: '1' });
const packDir = path.join(ROOT, 'content', 'packs');
/** The local draft lesson files, given to every synthetic family as drafts (tests only). */
export const packFiles = readdirSync(packDir).filter((f) => f.endsWith('.json')).sort().map((name) => ({ name, text: readFileSync(path.join(packDir, name), 'utf8') }));

/** A fresh, migrated, in-memory database. Sign-up is switched on, as the operator would, unless asked not to. */
export function memoryDatabase({ signupOpen = true } = {}) {
  const db = new LocalD1(':memory:');
  migrate(db, path.join(ROOT, 'api', 'migrations'));
  if (signupOpen) db.sqlite.prepare("UPDATE setting SET value = '1' WHERE key = 'signup_open'").run();
  return db;
}

/** The same client the HTTP tests use, but calling the handler directly with a chosen database. */
export class DirectBrowser extends Browser {
  /** clock, if given, is { t: milliseconds }; the handler then uses it as the current time. */
  constructor(db, clock = null, { address } = {}) {
    super({ apiOrigin: 'http://localhost:8787', siteOrigin: 'http://localhost:8090' }, { address });
    this.db = db;
    this.clock = clock;
    /** Extra settings for the handler's environment, e.g. { config } for a test of a setting. */
    this.env = {};
  }

  async request(method, pathName, body, { headers: extra = {} } = {}) {
    const headers = this.headersFor(method, extra);
    if (body !== undefined) headers['content-type'] = 'application/json';
    const response = await handle(
      new Request(this.api + pathName, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }),
      { db: this.db, config, clientAddress: this.address, packFiles, seedPacks: true, log: console.error, ...(this.clock ? { now: () => this.clock.t } : {}), ...this.env },
    );
    this.keepCookies(response.headers.getSetCookie());
    return { status: response.status, json: await response.json(), headers: response.headers };
  }
}

/** A database whose next batch for which shouldPause(statements) is true waits until released. */
export function gatedDatabase(db, shouldPause) {
  let reached;
  let release;
  const stopped = new Promise((r) => { reached = r; });
  const released = new Promise((r) => { release = r; });
  let armed = true;
  return {
    stopped,
    release,
    db: {
      prepare: (...args) => db.prepare(...args),
      batch: async (statements) => {
        if (armed && shouldPause(statements)) {
          armed = false;
          reached();
          await released;
        }
        return db.batch(statements);
      },
    },
  };
}

export async function waitForGate(gate) {
  let timer;
  try {
    await Promise.race([gate.stopped, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('the paused write was never reached')), 5000); })]);
  } finally {
    clearTimeout(timer);
  }
}

