// Home: overall progress and a card per collection.
import { h, set } from '../dom.js';
import { icon } from '../ui/icons.js';
import { section, ring, bar, badge } from '../ui/components.js';
import { href } from '../router.js';
import { statusCounts } from '../filter.js';
import { prefs } from '../prefs.js';
import { collectedThisWeek, collectionsFinished, nextMilestone, continueTarget } from '../home-stats.js';
import { missableEntries, groupEntries } from '../missables.js';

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

// "Your Next Adventure" (#58): compact, actionable shortcuts.
function shortcut({ id, href: to, iconName, tone, title, meta }) {
  return h('a', { class: ['shortcut', `accent-${tone}`], href: to, dataset: { shortcut: id } },
    h('span', { class: 'shortcut-icon', 'aria-hidden': 'true' }, icon(iconName, { size: 22 })),
    h('span', { class: 'shortcut-body' },
      h('span', { class: 'shortcut-title', text: title }),
      h('span', { class: 'shortcut-meta', text: meta })),
    icon('chevron'));
}

export function nextAdventure(cols, progress) {
  const out = [];
  // Explore Leonida: the map, filtered to what's still to collect.
  const mappedItems = cols.flatMap((c) => c.items).filter((it) => it.spawns.some((s) => s.coords?.system === 'leonida-m'));
  if (mappedItems.length) {
    const left = mappedItems.filter((it) => !progress.isDone(it.id)).length;
    out.push(shortcut({
      id: 'explore', href: left ? `${href('map')}?show=remaining` : href('map'), iconName: 'compass', tone: 'teal', title: 'Explore Leonida',
      meta: left ? `${left} still to collect on the map` : 'Everything on the map is done',
    }));
  }
  // Don't miss a thing: chapter-aware Missables (#29). Counts only, so no
  // names from later chapters leak; hidden when nothing is known to be missable.
  const entries = missableEntries(cols);
  if (entries.length) {
    const chapter = prefs.get().chapter;
    const g = groupEntries(entries, Number.isInteger(chapter) ? chapter : null, { isDone: (id) => progress.isDone(id), hideDone: true });
    const open = new Set(entries.filter((e) => !progress.isDone(e.item.id)).map((e) => e.item.id)).size;
    const closing = new Set(g['last-chance'].map((e) => e.item.id)).size;
    out.push(shortcut({
      id: 'missables', href: href('missables'), iconName: 'clock', tone: 'orange', title: 'Don\'t miss a thing',
      meta: !open ? 'Nothing left to miss'
        : Number.isInteger(chapter) ? (closing ? `${closing} closing in chapter ${chapter}` : `Nothing closes in chapter ${chapter}`)
          : `${open} missable ${open === 1 ? 'item' : 'items'} · set your chapter`,
    }));
  }
  // Continue collecting: the last collection, or a first one for new players.
  const t = continueTarget(cols, progress, prefs.get().lastCollection);
  if (t) {
    const c = t.collection;
    const left = c.items.filter((it) => !progress.isDone(it.id)).length;
    const noun = left === 1 ? c.itemNoun.one : c.itemNoun.many;
    out.push(shortcut({
      id: 'continue', href: href('checklist', c.id), iconName: 'play', tone: 'pink',
      title: t.reason === 'start' ? 'Start collecting' : 'Continue collecting',
      meta: t.reason === 'start' ? `Try ${c.shortTitle}: ${left} ${noun}` : `${c.shortTitle} · ${left} ${noun} to go`,
    }));
  }
  return out;
}

// Completionist Stats (#58): only metrics the progress record supports.
export function completionistStats(cols, progress, now = new Date()) {
  const items = cols.flatMap((c) => c.items);
  if (!items.length) return null;
  const done = items.filter((it) => progress.isDone(it.id)).length;
  const fin = collectionsFinished(cols, progress);
  const week = collectedThisWeek(cols, progress, now);
  const next = nextMilestone(done, items.length);
  const card = (id, iconName, tone, value, label, sub) => h('div', { class: ['stat-card', `accent-${tone}`], dataset: { stat: id } },
    h('span', { class: 'shortcut-icon', 'aria-hidden': 'true' }, icon(iconName, { size: 20 })),
    h('span', { class: 'stat-card-text' },
      h('span', { class: 'stat-card-value', text: value }),
      h('span', { class: 'stat-card-label', text: label }),
      sub && h('span', { class: 'stat-card-sub', text: sub })));
  return h('div', { class: 'stats-block' },
    h('div', { class: 'grid stats-row' },
      card('collections', 'trophy', 'orange', `${fin.done} of ${fin.total}`, fin.total === 1 ? 'Collection finished' : 'Collections finished'),
      card('week', 'calendar', 'violet', String(week), week === 1 ? 'Item this week' : 'Items this week', 'Since Monday')),
    next
      ? h('div', { class: 'milestone', dataset: { stat: 'milestone' } },
        h('span', { class: 'shortcut-icon accent-pink', 'aria-hidden': 'true' }, icon('flag', { size: 20 })),
        h('div', { class: 'milestone-body' },
          h('p', { class: 'milestone-title' },
            h('span', { text: next.all ? `Next: all ${next.target} tracked items` : next.target === 10 && done < 10 ? 'Next: your first 10 items' : `Next: ${next.target} items` }),
            h('span', { class: 'milestone-left', text: `${next.left} to go` })),
          bar({ done: done - next.from, total: next.target - next.from, label: `Progress to ${next.target} items` })))
      : h('div', { class: 'milestone is-complete', dataset: { stat: 'milestone' } },
        h('span', { class: 'shortcut-icon accent-teal', 'aria-hidden': 'true' }, icon('check', { size: 20 })),
        h('p', { class: 'milestone-title', text: 'Every tracked item complete' })),
    h('p', { class: 'stats-note', text: 'Counts each tracked item once across the collections you show. Milestones are atlasVI goals, not game achievements.' }));
}

export function createHomeView({ catalog, progress }) {
  const el = h('div', { class: 'view view-home' });
  const render = () => {
    const cols = prefs.visibleCollections(catalog);
    const all = cols.flatMap((c) => c.items);
    const { done, remaining } = statusCounts(all, (id) => progress.isDone(id));
    const reportedOnly = cols.some((c) => c.total.status !== 'confirmed');
    const goals = (catalog.goals || []).filter((g) => g.items.some((it) => cols.includes(it.collection)));
    const shortcuts = nextAdventure(cols, progress);
    const stats = completionistStats(cols, progress);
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
      shortcuts.length ? section('Your next adventure', h('div', { class: 'grid shortcuts' }, shortcuts)) : null,
      stats && section('Completionist stats', stats),
      reportedOnly && h('p', { class: 'fineprint', dataset: { testid: 'home-caveat' } }, badge('Reported', 'warn'), ' Totals come from published guides and have not been confirmed in-game for this app, so they track this list, not official game completion. ',
        h('a', { href: `${href('settings')}?section=coverage`, text: 'Data coverage' }), '.'),
    );
  };
  render();
  const unsubs = [progress.subscribe(render), prefs.subscribe(render)];
  const unsub = () => unsubs.forEach((u) => u());
  return { el, key: 'home', title: 'Home', destroy: unsub };
}
