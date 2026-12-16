// The stand-in for Stripe (fake-stripe.mjs) behind a port on this computer, for tests that run the
// real development server (GEK_TEST_STRIPE). The test holds the stand-in itself and changes it at will.
import http from 'node:http';
import { FakeStripe, SETTINGS } from './fake-stripe.mjs';

/** @returns {Promise<{ stripe: FakeStripe, env: object, stop: () => Promise<void> }>} `env` is for runServer */
export async function stripeServer() {
  const stripe = new FakeStripe();
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      const reply = await stripe.fetch(`https://api.stripe.com${req.url}`, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks).toString() : undefined });
      res.writeHead(reply.status, { 'content-type': 'application/json' }).end(await reply.text());
    } catch { req.socket.destroy(); }   // no answer at all, as when the connection breaks
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { BILLING, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE } = SETTINGS;
  return {
    stripe,
    env: { BILLING, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE, GEK_TEST_STRIPE: String(server.address().port) },
    stop: () => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }),
  };
}
