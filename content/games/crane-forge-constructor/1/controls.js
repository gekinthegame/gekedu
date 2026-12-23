(() => {
  'use strict';

  function el(tag, props = {}, kids = []) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...kids);
    return node;
  }

  function makePieceCard({ piece, onChangePiece }) {
    const countEl = el('span', { className: 'count', id: `count-${piece}`, textContent: '0' });
    const less = el('button', { type: 'button', id: `less-${piece}`, textContent: '−' });
    less.setAttribute('aria-label', `One fewer ${piece}`);
    less.addEventListener('click', () => onChangePiece(piece, -1));

    const more = el('button', { type: 'button', id: `more-${piece}`, textContent: '+' });
    more.setAttribute('aria-label', `One more ${piece}`);
    more.addEventListener('click', () => onChangePiece(piece, 1));

    return el('div', { className: 'piece-card' }, [
      el('span', { className: 'piece-name', textContent: piece }),
      el('div', { className: 'piece-controls' }, [less, countEl, more]),
    ]);
  }

  function buildBuildNumber({ work, item, onChangePiece, onSplitPiece, onClear, onSubmit }) {
    const pieces = item.data.pieces || [];
    const cards = pieces.map((piece) => makePieceCard({ piece, onChangePiece }));
    const rowControls = [];

    if (pieces.includes('hundreds') && pieces.includes('tens')) {
      const split100 = el('button', { type: 'button', id: 'split-hundreds', textContent: 'Split 100 → 10 tens' });
      split100.addEventListener('click', () => onSplitPiece('hundreds', 'tens'));
      rowControls.push(split100);
    }
    if (pieces.includes('tens') && pieces.includes('ones')) {
      const split10 = el('button', { type: 'button', id: 'split-tens', textContent: 'Split 10 → 10 ones' });
      split10.addEventListener('click', () => onSplitPiece('tens', 'ones'));
      rowControls.push(split10);
    }

    const clearBtn = el('button', { type: 'button', id: 'clear-blocks', textContent: 'Clear' });
    clearBtn.addEventListener('click', onClear);

    const lockBtn = el('button', { id: 'lock', type: 'button', className: 'primary', textContent: 'Lock in' });
    lockBtn.addEventListener('click', onSubmit);
    rowControls.push(clearBtn, lockBtn);

    work.append(el('div', { className: 'pieces-grid' }, cards), el('div', { className: 'row' }, rowControls));
  }

  function buildNumberEntry({ work, item, isBlocked, feedbackEl, onTyped, onSubmit }) {
    const maxDigits = item.data.maxDigits;
    const input = el('input', {
      id: 'number',
      type: 'text',
      inputMode: 'numeric',
      autocomplete: 'off',
      maxLength: maxDigits,
    });
    input.setAttribute('aria-label', 'Your number');
    const syncTyped = () => onTyped(input.value);
    input.addEventListener('input', syncTyped);

    const submit = () => {
      if (isBlocked()) return;
      const raw = input.value.trim();
      if (!/^[0-9]+$/.test(raw) || raw.length > maxDigits) {
        feedbackEl.textContent = 'Type a number first.';
        return;
      }
      const num = Number(raw);
      if (!Number.isSafeInteger(num) || num < 0 || num > 10 ** maxDigits - 1) {
        feedbackEl.textContent = 'Type a valid number.';
        return;
      }
      onSubmit({ number: num });
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });

    const padButtons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => {
      const btn = el('button', { type: 'button', textContent: digit });
      btn.addEventListener('click', () => {
        if (isBlocked() || input.value.length >= maxDigits) return;
        input.value += digit;
        syncTyped();
      });
      return btn;
    });

    const backBtn = el('button', { type: 'button', id: 'key-back', textContent: '⌫' });
    backBtn.setAttribute('aria-label', 'Delete digit');
    backBtn.addEventListener('click', () => {
      if (isBlocked()) return;
      input.value = input.value.slice(0, -1);
      syncTyped();
    });
    padButtons.push(backBtn);

    const lockBtn = el('button', { id: 'lock', type: 'button', className: 'primary', textContent: 'Lock in' });
    lockBtn.addEventListener('click', submit);

    work.append(el('div', { className: 'row' }, [input, lockBtn]), el('div', { className: 'keypad' }, padButtons));
  }

  window.ForgeControls = {
    buildBuildNumber,
    buildNumberEntry,
  };
})();
