import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

export const HOST_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>G1 Keypad Host</title></head>
<body style="margin:0"><iframe id="g" style="width:100vw;height:100vh;border:0;display:block" allow="autoplay"></iframe>
<script type="module">
import * as P from '/site/js/game-protocol.js';
window.loadBundle = (id) => new Promise((resolve) => {
  const frame = document.getElementById('g');
  const ch = new MessageChannel();
  const state = { id, hostState: 'connecting', paused: false, mode: 'fast', sent: [], bugs: [], announces: [], frameErrors: [] };
  ch.port1.onmessage = (e) => {
    const msg = e.data;
    state.sent.push(msg);
    const shape = P.checkMessage(P.FROM_BUNDLE, msg);
    if (!shape.ok) state.bugs.push('shape: ' + shape.why);
    if (msg.type !== 'ready' && !P.legalNow(msg.type, { state: state.hostState, paused: state.paused, kind: 'game', mode: state.mode })) state.bugs.push('illegal: ' + msg.type);
    if (msg.type === 'save-state' && !P.stateOk(msg.state)) state.bugs.push('bad state');
    if (msg.type === 'announce') {
      if (msg.text.length > 200) state.bugs.push('announce >200: ' + msg.text.length);
      state.announces.push(msg.text);
    }
    if (msg.type === 'ready') { state.hostState = 'starting'; resolve(state); }
    else if (msg.type === 'need-item') state.hostState = 'requested';
    else if (msg.type === 'answer') state.hostState = 'pending';
    else if (msg.type === 'skipped') state.hostState = 'idle';
  };
  frame.onload = () => {
    frame.contentWindow.addEventListener('error', (ev) => state.frameErrors.push(String(ev.message)));
    frame.contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [ch.port2]);
  };
  window.H = state;
  window.send = (type, fields = {}) => {
    const msg = { gek: 1, type, ...fields };
    const shape = P.checkMessage(P.FROM_HOST, msg);
    if (!shape.ok) throw new Error('host msg: ' + shape.why);
    if (!P.HOST_LEGAL[type].includes(state.hostState)) throw new Error('host state: ' + type + ' in ' + state.hostState);
    if (type === 'init') state.hostState = 'idle';
    if (type === 'item') state.hostState = 'showing';
    if (type === 'result') state.hostState = fields.done ? 'idle' : 'showing';
    if (type === 'rejected') state.hostState = 'showing';
    if (type === 'finished') state.hostState = 'finished';
    if (type === 'pause') state.paused = true;
    if (type === 'resume') state.paused = false;
    if (type === 'settings') state.mode = fields.mode;
    ch.port1.postMessage(msg);
  };
  frame.src = '/bundles/' + id + '/index.html?r=' + Math.random().toString(36).slice(2);
});
window.readyHost = true;
</script></body></html>`;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      } else {
        for (const fn of this.events) fn(m);
      }
    };
  }
  async open() {
    if (this.ws.readyState !== WebSocket.OPEN) {
      await new Promise((res, rej) => {
        this.ws.onopen = res;
        this.ws.onerror = rej;
      });
    }
  }
  send(method, params = {}) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.pending.set(id, { resolve: res, reject: rej }));
  }
  async runExpr(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  }
  close() {
    try {
      this.ws.close();
    } catch {
      // Socket may already be closed.
    }
  }
}

export async function waitFor(cdp, expr, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await cdp.runExpr(expr)) return;
    await sleep(50);
  }
  throw new Error(`Timeout waiting for: ${expr}`);
}

export async function startServer(root, bdir, id) {
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (u === '/host.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(HOST_HTML);
      return;
    }
    if (u.startsWith('/site/')) {
      const fp = path.join(root, u.slice(1));
      if (!fs.existsSync(fp)) { res.writeHead(404); res.end('nf'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      res.end(fs.readFileSync(fp));
      return;
    }
    const prefix = `/bundles/${id}/`;
    if (u.startsWith(prefix)) {
      const fp = path.join(bdir, u.slice(prefix.length) || 'index.html');
      if (!fs.existsSync(fp)) { res.writeHead(404); res.end('nf'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      res.end(fs.readFileSync(fp));
      return;
    }
    res.writeHead(404);
    res.end('nf');
  });
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  return { server, port: server.address().port };
}
