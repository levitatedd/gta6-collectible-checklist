// One toast at a time, announced politely to screen readers. Used for undo.
import { h, clear } from '../dom.js';

let region;
let timer;

export function mountToasts(el) {
  region = el;
}

export function toast(message, { actionLabel, onAction, timeout = 6000 } = {}) {
  if (!region) return;
  clearTimeout(timer);
  clear(region);
  const close = () => {
    clearTimeout(timer);
    node.classList.add('toast-leaving');
    setTimeout(() => node.remove(), 180);
  };
  const node = h('div', { class: 'toast', role: 'status' },
    h('span', { class: 'toast-text', text: message }),
    actionLabel && h('button', { type: 'button', class: 'toast-action', onclick: () => { close(); onAction?.(); } }, actionLabel));
  region.append(node);
  timer = setTimeout(close, timeout);
  return close;
}
