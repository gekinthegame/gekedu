(() => {
  'use strict';

  const KEY_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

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

  function makeKeypadHandlers({ input, readout, maxDigits, isBlocked, feedbackEl, onTyped, onSubmit }) {
    const sync = (val) => {
      readout.textContent = val === '' ? 'Tap digits' : `Number: ${val}`;
      onTyped(val);
    };

    const appendDigit = (digit) => {
      if (isBlocked()) return;
      const cur = input.value.trim();
      const next = cur === '0' ? digit : cur + digit;
      if (next.length > maxDigits) {
        feedbackEl.textContent = `Up to ${maxDigits} digit${maxDigits === 1 ? '' : 's'}. Tap Backspace or Clear to change.`;
        return;
      }
      input.value = next;
      feedbackEl.textContent = '';
      sync(next);
    };

    const backspace = () => {
      if (isBlocked()) return;
      const next = input.value.trim().slice(0, -1);
      input.value = next;
      feedbackEl.textContent = '';
      sync(next);
    };

    const clear = () => {
      if (isBlocked()) return;
      input.value = '';
      feedbackEl.textContent = '';
      sync('');
    };

    const submit = () => {
      if (isBlocked()) return;
      const raw = input.value.trim();
      if (raw === '') {
        feedbackEl.textContent = 'Tap digits first.';
        return;
      }
      if (!/^[0-9]+$/.test(raw)) {
        feedbackEl.textContent = 'Use digits 0–9 only.';
        return;
      }
      if (raw.length > maxDigits) {
        feedbackEl.textContent = `Up to ${maxDigits} digit${maxDigits === 1 ? '' : 's'}.`;
        return;
      }
      onSubmit({ number: Number(raw) });
    };

    return { sync, appendDigit, backspace, clear, submit };
  }

  function buildNumberKeypad(opts) {
    const { work, item, playLabel } = opts;
    const maxDigits = item.data.maxDigits;
    const input = el('input', {
      id: 'number',
      type: 'text',
      inputMode: 'numeric',
      autocomplete: 'off',
      maxLength: maxDigits,
      placeholder: '?',
    });
    input.setAttribute('aria-label', 'Your number');
    const readout = el('span', { id: 'picked-number', className: 'picked-number', textContent: 'Tap digits' });
    readout.setAttribute('aria-live', 'polite');
    const limitNote = el('span', {
      className: 'digit-limit',
      textContent: `Up to ${maxDigits} digit${maxDigits === 1 ? '' : 's'}`,
    });
    const actions = makeKeypadHandlers({ ...opts, input, readout, maxDigits });

    input.addEventListener('input', () => actions.sync(input.value.trim()));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') actions.submit();
    });

    const digitBtn = (d) => {
      const btn = el('button', { type: 'button', className: 'key-btn', id: `key-${d}`, textContent: d });
      btn.dataset.digit = d;
      btn.setAttribute('aria-label', `Digit ${d}`);
      btn.addEventListener('click', () => actions.appendDigit(d));
      return btn;
    };

    const backBtn = el('button', { type: 'button', className: 'key-btn key-util', id: 'key-back', textContent: '⌫' });
    backBtn.setAttribute('aria-label', 'Backspace');
    backBtn.addEventListener('click', actions.backspace);

    const clearBtn = el('button', { type: 'button', className: 'key-btn key-util', id: 'tile-clear', textContent: 'Clear' });
    clearBtn.setAttribute('aria-label', 'Clear number');
    clearBtn.addEventListener('click', actions.clear);

    const sendBtn = el('button', { id: 'play', type: 'button', className: 'primary go-btn', textContent: playLabel || 'Light!' });
    sendBtn.addEventListener('click', actions.submit);

    const gridKids = [...KEY_ORDER.map(digitBtn), digitBtn('0'), backBtn, clearBtn];
    const grid = el('div', { className: 'keypad-grid' }, gridKids);
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'Number keypad');
    const bar = el('div', { className: 'keypad-bar' }, [input, readout, sendBtn]);
    const wrap = el('div', { className: 'keypad-wrap' }, [bar, grid, limitNote]);
    work.append(wrap);
    return actions;
  }

  window.GKControls = { buildChoices, buildNumberTiles: buildNumberKeypad };
})();
