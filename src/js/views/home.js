// Home: overall progress and a card per collection.
import { h, set } from '../dom.js';
import { icon } from '../ui/icons.js';
import { section, ring, bar, badge } from '../ui/components.js';
import { href } from '../router.js';
import { statusCounts } from '../filter.js';
import { prefs } from '../prefs.js';
import { missablesCard } from './missables.js';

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

// A goal that spans collections, e.g. "Read 30 of the 34 reading items".
export function goalCard(g, progress) {
  const isGroups = g.unit === 'groups';
  const units = isGroups ? g.groups : g.items;
  const unitDone = (u) => (isGroups ? u.items.length > 0 && u.items.every((it) => progress.isDone(it.id)) : progress.isDone(u.id));
  const done = units.filter(unitDone).length;
  const target = g.required ?? units.length;
  const noun = isGroups ? 'sets' : 'items';
  return h('div', { class: 'collection-card goal-card', dataset: { goal: g.id } },
    ring({ done: Math.min(done, target), total: target, label: g.title, size: 'sm' }),
    h('div', { class: 'collection-body' },
      h('h3', { class: 'collection-title', text: g.title }),
      h('p', { class: 'collection-meta', text: `${done} of ${target} ${isGroups ? 'sets ' : ''}needed${g.required && g.required < units.length ? ` · ${units.length} ${noun} count towards it` : ''}` }),
      g.note && h('p', { class: 'collection-meta muted', text: g.note }),
      g.status !== 'confirmed' && badge(g.status === 'reported' ? 'Reported' : 'Unconfirmed', 'warn', 'Not confirmed in-game')));
}

export function createHomeView({ catalog, progress }) {
  const el = h('div', { class: 'view view-home' });
  const render = () => {
    const cols = prefs.visibleCollections(catalog);
    const all = cols.flatMap((c) => c.items);
    const { done, remaining } = statusCounts(all, (id) => progress.isDone(id));
    const spots = all.reduce((n, it) => n + it.spawns.length, 0);
    const mapped = all.reduce((n, it) => n + it.spawns.filter((s) => s.coords).length, 0);
    const reportedOnly = cols.some((c) => c.total.status !== 'confirmed');
    const goals = (catalog.goals || []).filter((g) => g.items.some((it) => cols.includes(it.collection)));
    set(el, 
      h('section', { class: 'hero', 'aria-labelledby': 'hero-title' },
        h('img', { class: 'hero-logo', src: 'img/brand/logo-full-1024.webp', srcset: 'img/brand/logo-full-640.webp 640w, img/brand/logo-full-1024.webp 1024w, img/brand/logo-full-1536.webp 1536w', sizes: '(min-width: 760px) 380px, 80vw', width: '1536', height: '1024', alt: 'atlasVI: Explore. Collect. Complete.', decoding: 'async' }),
        h('p', { class: 'kicker', text: 'Leonida field guide' }),
        h('h1', { id: 'hero-title', class: 'hero-title' }, 'Track every ', h('span', { class: 'grad-text', text: 'collectible' })),
        h('div', { class: 'hero-stats' },
          ring({ done, total: all.length, label: 'Overall progress' }),
          h('div', { class: 'hero-stat-text' },
            h('span', { class: 'hero-stat-big', 'data-testid': 'overall-left', text: remaining ? `${remaining} to go` : 'All done' }),
            h('span', { class: 'muted', text: `${done} of ${all.length} tracked items complete` })))),
      section('Collections', h('div', { class: 'grid grid-cards' }, cols.map((c) => collectionCard(c, progress)))),
      goals.length ? section('Goals', h('div', { class: 'grid grid-cards' }, goals.map((g) => goalCard(g, progress)))) : null,
      (() => { const m = missablesCard(catalog, progress); return m && section('Before you move on', h('div', { class: 'grid grid-cards' }, m)); })(),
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
  const unsubs = [progress.subscribe(render), prefs.subscribe(render)];
  const unsub = () => unsubs.forEach((u) => u());
  return { el, key: 'home', title: 'Home', destroy: unsub };
}
