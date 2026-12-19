// The home Wi-Fi link (docs/HOME_WIFI.md). On the computer a signed-in parent asks for a code;
// on a phone or tablet, over the link, that code makes the device its own passkey. The code is
// typed by hand: it is never put in an address, kept in the browser, or written to the console.
import { api } from './api.js';
import { h, act } from './ui.js';
import { createPasskey } from './passkey.js';

const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** On the computer: the card where a parent gets a code for a phone or tablet. */
export function homeLinkCard(error) {
  const shown = h('div', { id: 'home-link-shown' });
  let timer = null;
  const hide = () => { clearTimeout(timer); shown.replaceChildren(); };
  const ask = (e) => act(e.currentTarget, error, async () => {
    hide();
    const made = await api('POST', '/api/parent/home-link/code');
    shown.replaceChildren(
      h('p', {}, 'On the phone or tablet, joined to your home Wi-Fi, open this address:'),
      h('p', {}, h('code', { id: 'home-link-address' }, made.link)),
      h('p', {}, 'Choose “Add this phone or tablet” there and type this code:'),
      h('p', {}, h('code', { class: 'secret', id: 'home-link-code' }, made.code)),
      h('p', { class: 'muted', id: 'home-link-until' }, `It works once, until ${clock(made.expiresAt)}, and only while you stay signed in here. Asking for a new code ends this one.`),
      h('button', { class: 'plain small', id: 'home-link-hide', type: 'button', onclick: hide }, 'Hide the code'),
    );
    // The code is taken off the screen when it has ended.
    timer = setTimeout(hide, Math.max(0, made.expiresAt - Date.now()));
  });
  return h('section', { class: 'card', id: 'home-link-card' },
    h('h2', {}, 'Phone or tablet at home'),
    h('p', {}, 'A phone or tablet on your home Wi-Fi can sign in to your family with its own passkey. Nothing on this computer changes.'),
    h('button', { class: 'plain', id: 'home-link-ask', onclick: ask }, 'Add a phone or tablet'),
    shown,
  );
}

/** Over the link: the form where the code from the computer makes this device its passkey. */
export function addDeviceForm(error, render) {
  const code = h('input', { type: 'text', id: 'home-link-input', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '16' });
  const button = h('button', { id: 'home-link-submit', type: 'submit' }, 'Add this phone or tablet');
  return h('form', {
    class: 'card', id: 'home-link-form',
    onsubmit: (e) => {
      e.preventDefault();
      act(button, error, async () => {
        const typed = code.value;
        const begin = await api('POST', '/api/home-link/begin', { code: typed });
        const credential = await createPasskey(begin.publicKey);
        await api('POST', '/api/home-link/finish', { code: typed, challengeId: begin.challengeId, credential, label: 'Phone or tablet' });
        code.value = '';
        await render();
      });
    },
  },
  h('h2', {}, 'First time on this phone or tablet?'),
  h('p', {}, 'On the family computer, sign in as the parent and choose “Add a phone or tablet”. Type the code it shows here.'),
  h('label', { for: 'home-link-input' }, 'Code from the computer'), code,
  h('p', {}, button));
}

/** Over the link the operator's page is not offered. */
export const notOverLink = () => [
  h('h1', {}, 'Not on this address'),
  h('p', { id: 'home-link-closed' }, 'The operator’s page is used on the family computer itself.'),
  h('p', { class: 'muted' }, h('a', { href: '#/parent' }, 'Parent sign-in')),
];
