(() => {
  'use strict';

  function el(tag, props = {}, kids = []) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...kids);
    return node;
  }

  function buildChoices({ work, item, onPick, onFocus }) {
    const buttons = item.data.options.map((option, i) => {
      const btn = el('button', { type: 'button', className: 'choice', id: `choice-${i + 1}` }, [
        el('span', { className: 'key', textContent: String(i + 1) }),
        el('span', { textContent: option.label }),
      ]);
      btn.dataset.option = option.id;
      btn.setAttribute('aria-label', `Choice ${i + 1}: ${option.label}`);
      btn.addEventListener('click', () => onPick(option.id));
      btn.addEventListener('focus', () => onFocus(option.id));
      return btn;
    });
    work.append(el('div', { className: 'choices' }, buttons));
  }

  function buildNumberEntry({ work, item, isBlocked, feedbackEl, playLabel, onTyped, onSubmit }) {
    const maxDigits = item.data.maxDigits;
    const input = el('input', { id: 'number', type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: maxDigits });
    input.setAttribute('aria-label', 'Your number');
    const sync = () => onTyped(input.value);
    input.addEventListener('input', sync);

    const submit = () => {
      if (isBlocked()) return;
      const raw = input.value.trim();
      if (!/^[0-9]+$/.test(raw) || raw.length > maxDigits) {
        feedbackEl.textContent = 'Type a number first.';
        return;
      }
      onSubmit({ number: Number(raw) });
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => {
      const btn = el('button', { type: 'button', textContent: digit });
      btn.addEventListener('click', () => {
        if (isBlocked() || input.value.length >= maxDigits) return;
        input.value += digit;
        sync();
      });
      return btn;
    });
    const back = el('button', { type: 'button', id: 'key-back', textContent: '⌫' });
    back.setAttribute('aria-label', 'Delete digit');
    back.addEventListener('click', () => {
      if (isBlocked()) return;
      input.value = input.value.slice(0, -1);
      sync();
    });
    keys.push(back);

    const play = el('button', { id: 'play', type: 'button', className: 'primary', textContent: playLabel || 'Lock in' });
    play.addEventListener('click', submit);
    work.append(el('div', { className: 'row' }, [input, play]), el('div', { className: 'keypad' }, keys));
  }

  function makePieceColumn(piece, label, cap, counts, refresh, isBlocked) {
    const minus = el('button', { type: 'button', id: `${piece}-minus`, textContent: '−' });
    minus.setAttribute('aria-label', `Remove one ${label}`);
    const plus = el('button', { type: 'button', id: `${piece}-plus`, textContent: '+' });
    plus.setAttribute('aria-label', `Add one ${label}`);
    const readout = el('span', { className: 'piece-count', id: `${piece}-count`, textContent: '0' });
    minus.addEventListener('click', () => {
      if (isBlocked() || counts[piece] <= 0) return;
      counts[piece] -= 1;
      refresh();
      if (counts[piece] === 0 && !plus.disabled) plus.focus();
    });
    plus.addEventListener('click', () => {
      if (isBlocked() || counts[piece] >= cap) return;
      counts[piece] += 1;
      refresh();
      if (counts[piece] >= cap && !minus.disabled) minus.focus();
    });
    const col = el('div', { className: 'piece-col' }, [
      el('div', { className: 'piece-label', textContent: `${label} (max ${cap})` }),
      el('div', { className: 'piece-btns' }, [minus, readout, plus]),
    ]);
    return { col, minus, plus, readout };
  }

  function buildNumberForge({ work, item, isBlocked, playLabel, onBuild, onSubmit }) {
    const pieces = item.data.pieces || [];
    const caps = item.data.caps || {};
    const cap = (p) => (pieces.includes(p) ? Number(caps[p] || 0) : 0);
    const counts = { hundreds: 0, tens: 0, ones: 0 };
    const totalEl = el('span', { id: 'build-total', className: 'build-total', textContent: 'Total: 0' });
    const cols = {};
    const grid = el('div', { className: 'build-grid' });
    const splitH = el('button', { type: 'button', id: 'split-h', textContent: 'Split 100 → 10 tens' });
    const splitT = el('button', { type: 'button', id: 'split-t', textContent: 'Split 10 → 10 ones' });
    const clearBtn = el('button', { type: 'button', id: 'build-clear', textContent: 'Clear' });
    const lockBtn = el('button', { type: 'button', id: 'play', className: 'primary', textContent: playLabel || 'Drop & Lock in' });

    const refresh = () => {
      const total = 100 * counts.hundreds + 10 * counts.tens + counts.ones;
      totalEl.textContent = `Total: ${total}`;
      for (const p of ['hundreds', 'tens', 'ones']) {
        if (!cols[p]) continue;
        cols[p].readout.textContent = String(counts[p]);
        cols[p].minus.dataset.atLimit = String(counts[p] <= 0);
        cols[p].plus.dataset.atLimit = String(counts[p] >= cap(p));
        cols[p].minus.setAttribute('aria-disabled', String(counts[p] <= 0));
        cols[p].plus.setAttribute('aria-disabled', String(counts[p] >= cap(p)));
      }
      splitH.hidden = !(pieces.includes('hundreds') && pieces.includes('tens'));
      splitT.hidden = !(pieces.includes('tens') && pieces.includes('ones'));
      splitH.setAttribute('aria-disabled', String(!(counts.hundreds >= 1 && counts.tens + 10 <= cap('tens'))));
      splitT.setAttribute('aria-disabled', String(!(counts.tens >= 1 && counts.ones + 10 <= cap('ones'))));
      onBuild({ ...counts, pieces, caps });
    };

    for (const [p, lbl] of [['hundreds', '100s'], ['tens', '10s'], ['ones', '1s']]) {
      if (!pieces.includes(p)) continue;
      cols[p] = makePieceColumn(p, lbl, cap(p), counts, refresh, isBlocked);
      grid.append(cols[p].col);
    }
    splitH.addEventListener('click', () => {
      if (isBlocked() || counts.hundreds < 1 || counts.tens + 10 > cap('tens')) return;
      counts.hundreds -= 1; counts.tens += 10; refresh();
    });
    splitT.addEventListener('click', () => {
      if (isBlocked() || counts.tens < 1 || counts.ones + 10 > cap('ones')) return;
      counts.tens -= 1; counts.ones += 10; refresh();
    });
    clearBtn.addEventListener('click', () => {
      if (isBlocked()) return;
      counts.hundreds = 0; counts.tens = 0; counts.ones = 0; refresh();
    });
    lockBtn.addEventListener('click', () => {
      if (isBlocked()) return;
      onSubmit({ hundreds: counts.hundreds, tens: counts.tens, ones: counts.ones });
    });
    work.append(grid, el('div', { className: 'row build-actions' }, [totalEl, splitH, splitT, clearBtn, lockBtn]));
    refresh();
  }

  window.L5Controls = { buildChoices, buildNumberEntry, buildNumberForge };
})();
