// Home: overall progress and a card per collection.
import { h, set } from '../dom.js';
import { icon } from '../ui/icons.js';
import { section, ring, bar, badge } from '../ui/components.js';
import { href } from '../router.js';
import { statusCounts } from '../filter.js';

export function collectionCard(c, progress) {
  const { done, all, remaining } = statusCounts(c.items, (id) => progress.isDone(id));
  return h('a', { class: 'collection-card', href: href('checklist', c.id), dataset: { collection: c.id } },
    ring({ done, total: all, label: c.title, size: 'sm' }),
    h('div', { class: 'collection-body' },
      h('h3', { class: 'collection-title', text: c.title }),
      h('p', { class: 'collection-meta', text: remaining ? `${remaining} ${remaining === 1 ? c.itemNoun.one : c.itemNoun.many} to go` : `All ${c.completion.label.toLowerCase()}` }),
      bar({ done, total: all, label: `${c.title} progress` })),
    icon('chevron'));
}

export function createHomeView({ catalog, progress }) {
  const el = h('div', { class: 'view view-home' });
  const render = () => {
    const all = catalog.collections.flatMap((c) => c.items);
    const { done, remaining } = statusCounts(all, (id) => progress.isDone(id));
    const spots = all.reduce((n, it) => n + it.spawns.length, 0);
    const mapped = all.reduce((n, it) => n + it.spawns.filter((s) => s.coords).length, 0);
    const reportedOnly = catalog.collections.some((c) => c.total.status !== 'confirmed');
    set(el, 
      h('section', { class: 'hero', 'aria-labelledby': 'hero-title' },
        h('p', { class: 'kicker', text: 'Leonida field guide' }),
        h('h1', { id: 'hero-title', class: 'hero-title' }, 'Track every ', h('span', { class: 'grad-text', text: 'collectible' })),
        h('div', { class: 'hero-stats' },
          ring({ done, total: all.length, label: 'Overall progress' }),
          h('div', { class: 'hero-stat-text' },
            h('span', { class: 'hero-stat-big', 'data-testid': 'overall-left', text: remaining ? `${remaining} to go` : 'All done' }),
            h('span', { class: 'muted', text: `${done} of ${all.length} tracked items complete` })))),
      section('Collections', h('div', { class: 'grid grid-cards' }, catalog.collections.map((c) => collectionCard(c, progress)))),
      section('At a glance', h('div', { class: 'grid grid-2 grid-stats' },
        stat(remaining, 'Remaining'),
        stat(done, 'Complete'),
        stat(spots, 'Reported spots'),
        stat(mapped, 'Spots on the map'))),
      reportedOnly && h('p', { class: 'fineprint' }, badge('Reported', 'warn'), ' Totals come from published guides and have not been confirmed in-game for this app, so they track this list, not official game completion.'),
    );
  };
  const stat = (value, label) => h('div', { class: 'stat' }, h('div', { class: 'stat-value', text: String(value) }), h('div', { class: 'stat-label', text: label }));
  render();
  const unsub = progress.subscribe(render);
  return { el, key: 'home', title: 'Home', destroy: unsub };
}
