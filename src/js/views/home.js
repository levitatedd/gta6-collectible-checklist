import { h } from '../dom.js';
import { section, emptyState } from '../ui/components.js';
import { href } from '../router.js';

export function renderHome() {
  return h('div', { class: 'view view-home' },
    h('section', { class: 'hero', 'aria-labelledby': 'hero-title' },
      h('p', { class: 'kicker', text: 'Leonida field guide' }),
      h('h1', { id: 'hero-title', class: 'hero-title' }, 'Track every ', h('span', { class: 'grad-text', text: 'collectible' })),
      h('p', { class: 'hero-sub', text: 'An unofficial companion for GTA VI. Find, tick off and see what\'s left without leaving the game for long.' })),
    section('Collections',
      emptyState({ title: 'No collections yet', body: 'Collections appear here as they are verified.', action: h('a', { class: 'btn btn-ghost', href: href('settings') }, 'About this app') })));
}
