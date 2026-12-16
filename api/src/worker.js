// Hosted entry point for a Cloudflare Worker. NOT YET RUN OR DEPLOYED: Phase 9 validates hosting.
// It exists so the claim "the hosted API is the same handle() as the local one" is concrete:
// env.DB is a D1 database, which already has the prepare/bind/first/all/run/batch surface that
// app.js uses, and the variables are validated by the same validateConfig().
import { handle } from './app.js';
import { validateConfig } from './config.js';
import { noteZone } from './record-days.js';

let cached;
let ready;

export default {
  async fetch(request, env) {
    cached ??= validateConfig(env);
    // Nothing is answered, and so nothing is written, with another time zone than the one noted (docs/LEARNING_RECORD.md section 3.1).
    ready ??= noteZone(env.DB, cached.schoolTz).catch((err) => { ready = undefined; throw err; });
    await ready;
    // The caller's address comes from the platform, never from a header a caller can set.
    return handle(request, { db: env.DB, config: cached, clientAddress: request.headers.get('cf-connecting-ip') ?? 'unknown', log: (m) => console.error(m) });
  },
};
