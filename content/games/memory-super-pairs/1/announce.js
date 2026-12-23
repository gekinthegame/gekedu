(() => {
  'use strict';

  // Rate-limited, <=200-char word-boundary announcement queue for L5 games.
  const ANNOUNCE_GAP_MS = 1050;

  function chunkText(text, max = 200) {
    const out = [];
    let rest = String(text || '').trim();
    while (rest.length > max) {
      let cut = rest.lastIndexOf(' ', max);
      if (cut < 40) cut = max;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
    return out;
  }

  function create({ send, canSend }) {
    const queue = [];
    let lastAt = -ANNOUNCE_GAP_MS;

    function flush() {
      if (!queue.length || !canSend() || Date.now() - lastAt < ANNOUNCE_GAP_MS) return;
      lastAt = Date.now();
      send('announce', { text: queue.shift() });
    }

    function push(text, replace = false) {
      if (!text || !canSend()) return;
      if (replace) queue.length = 0;
      for (const part of chunkText(text, 200)) queue.push(part);
      flush();
    }

    function clear() {
      queue.length = 0;
    }

    return { push, flush, clear };
  }

  window.L5Announce = { create };
})();
