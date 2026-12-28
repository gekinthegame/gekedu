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

  function buildNumberTiles({ work, item, isBlocked, feedbackEl, playLabel, onTyped, onSubmit }) {
    const maxDigits = item.data.maxDigits;
    const maxVal = Math.min(20, 10 ** maxDigits - 1);
    const input = el('input', { id: 'number', type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: maxDigits });
    input.setAttribute('aria-label', 'Your number');
    const pickedReadout = el('span', { id: 'picked-number', className: 'picked-number', textContent: 'Pick a number' });
    const tiles = [];

    const markPicked = (val) => {
      pickedReadout.textContent = val === '' ? 'Pick a number' : `Picked: ${val}`;
      for (const t of tiles) t.classList.toggle('picked', t.dataset.num === val);
      onTyped(val);
    };

    const submit = () => {
      if (isBlocked()) return;
      const raw = input.value.trim();
      if (!/^[0-9]+$/.test(raw) || raw.length > maxDigits) {
        feedbackEl.textContent = 'Tap a number first.';
        return;
      }
      onSubmit({ number: Number(raw) });
    };

    input.addEventListener('input', () => markPicked(input.value.trim()));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

    for (let n = 0; n <= maxVal; n += 1) {
      const btn = el('button', { type: 'button', className: 'num-tile', id: `tile-${n}`, textContent: String(n) });
      btn.dataset.num = String(n);
      btn.setAttribute('aria-label', `Number ${n}`);
      btn.addEventListener('click', () => {
        if (isBlocked()) return;
        input.value = String(n);
        markPicked(String(n));
      });
      tiles.push(btn);
    }

    const sendBtn = el('button', { id: 'play', type: 'button', className: 'primary go-btn', textContent: playLabel || 'Go!' });
    sendBtn.addEventListener('click', submit);
    const clearBtn = el('button', { id: 'tile-clear', type: 'button', textContent: 'Clear' });
    clearBtn.addEventListener('click', () => {
      if (isBlocked()) return;
      input.value = '';
      markPicked('');
    });

    const kids = [el('div', { className: 'tile-grid' }, tiles)];
    const rowKids = [pickedReadout, sendBtn, clearBtn];
    if (10 ** maxDigits - 1 > 20) rowKids.unshift(input);
    else kids.push(el('div', { className: 'sr-wrap' }, [input]));
    kids.push(el('div', { className: 'row num-actions' }, rowKids));
    work.append(...kids);
  }

  window.GKControls = { buildChoices, buildNumberTiles };
})();
