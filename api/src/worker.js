// Hosted entry point for a Cloudflare Worker. NOT YET RUN OR DEPLOYED: Phase 9 validates hosting.
// It exists so the claim "the hosted API is the same handle() as the local one" is concrete:
// env.DB is a D1 database, which already has the prepare/bind/first/all/run/batch surface that
// app.js uses, and the variables are validated by the same validateConfig().
import { handle } from './app.js';
import { validateConfig } from './config.js';
import { noteZone } from './record-days.js';

export default {
  async fetch(request, env) {
    // The settings and the database of this request: a running Worker can be given others without being loaded anew.
    const config = validateConfig(env);
    // Nothing is answered, and so nothing is written, with another time zone than the one noted there (docs/LEARNING_RECORD.md section 3.1).
    await noteZone(env.DB, config.schoolTz);
    // The caller's address comes from the platform, never from a header a caller can set.
    // Story recordings (Lesson Format 2) are kept in a bucket under their own SHA-256. Without the bucket no clip is sent and stories show their captions.
    const storyMedia = env.STORY_MEDIA ? { get: async (sha256) => { const held = await env.STORY_MEDIA.get(`clips/${sha256}.mp3`); return held ? new Uint8Array(await held.arrayBuffer()) : null; } } : null;
    return handle(request, { db: env.DB, config, storyMedia, clientAddress: request.headers.get('cf-connecting-ip') ?? 'unknown', log: (m) => console.error(m) });
  },
};
