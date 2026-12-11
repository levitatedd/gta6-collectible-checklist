// Missables (#29): what the player could miss before moving on, by chapter.
// Uses the shared progress record, so ticking an item here is the same tick
// as in its collection, on the map and on Home.
import { h, set } from '../dom.js';
import { pageHeader, chip, emptyState, badge } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { thumb, itemTitle, toggleButton, availabilityBadges, displayName } from '../ui/item.js';
import { chapterSelect } from '../ui/chapter.js';
import { prefs } from '../prefs.js';
import { href } from '../router.js';
import { toggleWithUndo } from '../actions.js';
import { missableEntries, groupEntries } from '../missables.js';

const SECTIONS = {
  'last-chance': { title: (n) => `Last chance in chapter ${n}`, desc: 'These close when you finish this chapter.' },
  event: { title: () => 'Missable any time', desc: 'Lost through a choice or a one-off event rather than a chapter. Read the notes before you act.' },
  open: { title: () => 'Still open', desc: 'Available now and closing in a later chapter.' },
  closed: { title: () => 'Window passed', desc: 'Permanent ones may be gone for this playthrough; temporary ones come back later. Tick anything you already have.' },
  later: { title: () => 'Later chapters', desc: 'Names stay hidden until you reach their chapter.' },
  unknown: { title: () => 'All missables', desc: 'Set your chapter above to see what closes soon.' },
};

function windowText(av) {
  const from = av.fromChapter; const until = av.untilChapter;
  if (!Number.isInteger(until)) return av.note || null;
  if (from && from === until) return `Chapter ${from} only`;
  return from ? `Chapters ${from}–${until}` : `Until the end of chapter ${until}`;
}

export function createMissablesView({ catalog, progress }) {
  const el = h('div', { class: 'view view-missables' });
  const isDone = (id) => progress.isDone(id);
  let laterOpen = false;

  function row(e, stage) {
    const { item, spawn, availability: av } = e;
    const c = item.collection;
    const done = isDone(item.id);
    const masked = stage === 'later' && prefs.isHidden(item);
    const where = spawn ? (masked ? 'A copy in a later chapter' : `Copy at ${spawn.place}`) : null;
    const closedNote = stage === 'closed' ? (av.missable === 'temporary' ? 'Unavailable for now; comes back later.' : av.missable === 'permanent' ? 'May have been missed.' : 'Might not be available any more (unconfirmed).') : null;
    return h('li', { class: ['item', 'missable', done && 'is-done'], dataset: { missable: spawn?.id || item.id, stage } },
      h('a', { class: 'item-main', href: href('checklist', c.id, item.id), 'aria-label': `${displayName(item)}, ${c.shortTitle}` },
        thumb(item),
        h('div', { class: 'item-text' },
          ...itemTitle(item),
          h('p', { class: 'item-hint', text: [c.shortTitle, where, windowText(av)].filter(Boolean).join(' · ') }),
          h('div', { class: 'item-tags' },
            availabilityBadges({ ...av, fromChapter: null, untilChapter: null }),
            e.othersRemain ? badge('Other copies remain', 'good', 'Reading any copy counts') : null,
            done ? badge(`✓ ${c.completion.label}`, 'good') : null),
          closedNote && h('p', { class: 'item-hint warn', text: closedNote }))),
      toggleButton(item, progress, { onToggle: (it) => toggleWithUndo(it, progress) }));
  }

  const render = () => {
    const cols = prefs.visibleCollections(catalog);
    const entries = missableEntries(cols);
    const chapter = prefs.get().chapter;
    const hideDone = prefs.get().missables?.hideDone ?? false;
    const groups = groupEntries(entries, Number.isInteger(chapter) ? chapter : null, { isDone, hideDone });
    const select = chapterSelect(catalog, { id: 'missables-chapter' });
    const doneCount = entries.filter((e) => isDone(e.item.id)).length;

    const sections = Object.entries(groups).filter(([, list]) => list.length).map(([stage, list]) => {
      const s = SECTIONS[stage];
      const head = [h('h2', { class: 'section-title', text: `${s.title(chapter)} · ${list.length}` }), h('p', { class: 'fineprint', text: s.desc })];
      const body = h('ul', { class: 'items', 'aria-label': s.title(chapter) }, list.map((e) => row(e, stage)));
      if (stage === 'later') {
        const d = h('details', { class: 'later-details', open: laterOpen, ontoggle: () => { laterOpen = d.open; } },
          h('summary', {}, `${list.length} ${list.length === 1 ? 'missable opens' : 'missables open'} in later chapters`), body);
        return h('section', { class: 'section', dataset: { stage } }, head, d);
      }
      return h('section', { class: 'section', dataset: { stage } }, head, body);
    });

    set(el,
      pageHeader({ title: 'Missables', kicker: 'Before you move on', back: { href: href('checklist'), label: 'Checklist' } }),
      h('div', { class: 'card missables-intro' },
        select ? h('div', { class: 'setting' },
          h('label', { class: 'setting-text', for: 'missables-chapter' }, h('p', { class: 'setting-title', text: 'Your current chapter' }),
            h('p', { class: 'setting-desc', text: 'Only windows that close are listed. Ticks here are the same as in each collection.' })),
          select) : null,
        h('div', { class: 'chip-row' },
          chip({ label: 'Hide completed', pressed: hideDone, count: doneCount, onClick: () => prefs.update({ missables: { ...(prefs.get().missables || {}), hideDone: !hideDone } }) }))),
      entries.length
        ? (sections.length ? sections : emptyState({ title: 'Nothing left to miss', body: 'Everything listed here is complete.' }))
        : emptyState({ title: 'No missables known yet', body: 'Items appear here once sources confirm a window that closes.' }),
      h('p', { class: 'fineprint', text: 'Based on guides, not checked in-game. "Missable? Unknown" means sources don\'t agree or don\'t say. Optional completion here is separate from the game\'s own 100%.' }));
  };
  render();
  const unsubs = [progress.subscribe(render), prefs.subscribe(render)];
  return { el, key: 'missables', title: 'Missables', destroy: () => unsubs.forEach((u) => u()) };
}

// Entry point card for Home and the Checklist index.
export function missablesCard(catalog, progress) {
  const entries = missableEntries(prefs.visibleCollections(catalog));
  if (!entries.length) return null;
  const chapter = prefs.get().chapter;
  const g = groupEntries(entries, Number.isInteger(chapter) ? chapter : null, { isDone: (id) => progress.isDone(id), hideDone: true });
  const meta = Number.isInteger(chapter)
    ? (g['last-chance'].length ? `${g['last-chance'].length} closing in chapter ${chapter}` : 'Nothing closes this chapter')
    : `${entries.filter((e) => !progress.isDone(e.item.id)).length} to check · set your chapter`;
  return h('a', { class: 'collection-card missables-card', href: href('missables'), dataset: { missables: '' } },
    h('span', { class: 'item-thumb tone-2', 'aria-hidden': 'true' }, icon('clock', { size: 28 })),
    h('div', { class: 'collection-body' },
      h('h3', { class: 'collection-title', text: 'Missables' }),
      h('p', { class: 'collection-meta', text: meta })));
}
