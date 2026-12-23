(() => {
  'use strict';

  // The answer controls under the scene: one button per choice for choose-one, and a keypad for
  // number-entry. They only call back into game.js; game.js decides whether an answer may be sent.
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
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });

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

  window.L5Controls = { buildChoices, buildNumberEntry };
})();
