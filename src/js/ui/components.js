// Reusable building blocks shared by every view.
import { h } from '../dom.js';
import { icon } from './icons.js';

export function pageHeader({ title, kicker, back, actions }) {
  return h('header', { class: 'page-header' },
    back && h('a', { class: 'icon-btn', href: back.href, 'aria-label': back.label || 'Back' }, icon('back')),
    h('div', { class: 'page-heading' },
      kicker && h('p', { class: 'kicker', text: kicker }),
      h('h1', { class: 'page-title', text: title })),
    actions && h('div', { class: 'page-actions' }, actions));
}

export function section(title, ...children) {
  return h('section', { class: 'section', 'aria-label': title },
    h('h2', { class: 'section-title', text: title }),
    ...children);
}

// Circular progress meter. Percent is drawn with a conic gradient set through
// a CSS custom property (CSP-safe), and the numbers are always shown as text.
export function ring({ done, total, label, size = 'lg' }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return h('div', {
    class: ['ring', `ring-${size}`], role: 'img', 'aria-label': `${label}: ${done} of ${total}`,
    vars: { '--pct': `${pct}` },
  },
  h('div', { class: 'ring-inner' },
    h('span', { class: 'ring-count', text: `${done}` }),
    h('span', { class: 'ring-total', text: `of ${total}` })));
}

export function bar({ done, total, label }) {
  const pct = total ? (done / total) * 100 : 0;
  return h('div', { class: 'bar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done },
    h('div', { class: 'bar-fill', vars: { '--pct': `${pct}%` } }));
}

export function badge(text, tone = 'neutral', title) {
  return h('span', { class: ['badge', `badge-${tone}`], title }, text);
}

export function emptyState({ title, body, action }) {
  return h('div', { class: 'empty' },
    h('p', { class: 'empty-title', text: title }),
    body && h('p', { class: 'empty-body', text: body }),
    action);
}

// variant: 'toggle' for show/hide switches, 'all' for the All collections choice.
export function chip({ label, pressed, onClick, count, variant, lead, ariaLabel, title }) {
  return h('button', { type: 'button', class: ['chip', variant && `chip-${variant}`], 'aria-pressed': pressed ? 'true' : 'false', 'aria-label': ariaLabel, title, onclick: onClick },
    lead, label, count != null && h('span', { class: 'chip-count', text: String(count) }));
}
