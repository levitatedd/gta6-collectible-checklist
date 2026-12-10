// Confirmation dialog built on <dialog> (focus trap and Escape for free).
import { h } from '../dom.js';

export function confirmDialog({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'dlg-title' },
      h('form', { method: 'dialog', class: 'dialog-body' },
        h('h2', { id: 'dlg-title', class: 'dialog-title', text: title }),
        body && h('p', { class: 'dialog-text', text: body }),
        h('div', { class: 'dialog-actions' },
          h('button', { class: 'btn btn-ghost', value: 'cancel', autofocus: true }, cancelLabel),
          h('button', { class: ['btn', danger ? 'btn-danger' : 'btn-primary'], value: 'ok' }, confirmLabel))));
    dlg.addEventListener('close', () => {
      resolve(dlg.returnValue === 'ok');
      dlg.remove();
    });
    document.body.append(dlg);
    dlg.showModal();
  });
}
