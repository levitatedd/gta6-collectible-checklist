// One collection's checklist: progress, search, filters and the item list.
import { h, clear, set } from '../dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader, bar, chip, emptyState, badge } from '../ui/components.js';
import { thumb, itemTitle, primarySpawn, toggleButton, availabilityBadges } from '../ui/item.js';
import { tracksLocations, locationNoun } from '../catalog/types.js';
import { openSheet, closeSheet } from '../ui/sheet.js';
import { filterItems, statusCounts, areasOf } from '../filter.js';
import { prefs } from '../prefs.js';
import { href, go, back } from '../router.js';
import { toggleWithUndo } from '../actions.js';

const STATUS = [
  ['remaining', 'To do'],
  ['all', 'All'],
  ['done', null], // label from collection.completion.label
];

export function createCollectionView({ catalog, progress, collectionId, mapHref }) {
  const c = catalog.byId.get(collectionId);
  if (!c) return null;
  // Home's "Continue collecting" (#58) returns to the last collection opened.
  if (prefs.get().lastCollection !== c.id) prefs.update({ lastCollection: c.id });
  let f = prefs.filters(c.id);
  const isDone = (id) => progress.isDone(id);
  const toggle = (item) => toggleWithUndo(item, progress);

  const summary = h('div', { class: 'collection-summary card' });
  const search = h('input', {
    type: 'search', id: 'q', placeholder: `Search ${c.itemNoun.many}, places, areas`, autocomplete: 'off', enterkeyhint: 'search',
    'aria-label': `Search ${c.title}`, value: f.q,
    oninput: (e) => setF({ q: e.target.value }),
  });
  const clearBtn = h('button', { type: 'button', class: 'search-clear', 'aria-label': 'Clear search', hidden: !f.q, onclick: () => { search.value = ''; setF({ q: '' }); search.focus(); } }, icon('close', { size: 20 }));
  const statusRow = h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Show' });
  const groupRow = h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Group' });
  const areaSelect = h('select', { class: 'select', id: 'area', 'aria-label': 'Area', onchange: (e) => setF({ area: e.target.value }) });
  const resultLine = h('div', { class: 'result-line', 'aria-live': 'polite' });
  const list = h('ul', { class: 'items', 'aria-label': c.title });

  function setF(patch) {
    f = { ...f, ...patch };
    prefs.setFilters(c.id, f);
    renderControls();
    renderList();
  }

  function renderSummary() {
    const { done, all } = statusCounts(c.items, isDone);
    const left = all - done;
    set(summary, 
      h('div', { class: 'summary-top' },
        h('p', { class: 'summary-big' }, h('span', { class: 'summary-done', 'data-testid': 'done-count', text: String(done) }), h('span', { class: 'summary-of', text: ` / ${all} ${c.completion.label.toLowerCase()}` })),
        h('p', { class: 'summary-left', 'data-testid': 'left-count', text: left ? `${left} to go` : 'All done!' })),
      bar({ done, total: all, label: `${c.title}: ${done} of ${all} ${c.completion.label.toLowerCase()}` }),
      h('p', { class: 'summary-note' }, c.total.status === 'confirmed' ? `${all} ${c.itemNoun.many} in the game.`
        : c.total.status === 'reported' ? (c.total.count === all ? `Out of ${all} ${c.itemNoun.many} reported by guides; not yet confirmed in-game.` : `Out of ${all} ${c.itemNoun.many} listed here. Guides report ${c.total.count}; not yet confirmed in-game.`)
          : `Out of ${all} ${c.itemNoun.many} listed so far. The game total is not known yet.`),
      c.availability ? h('div', { class: 'item-tags' }, availabilityBadges(c.availability)) : null,
      c.availability?.note ? h('p', { class: 'summary-note', text: c.availability.note }) : null,
      unlockDetails());
  }

  let unlockOpen = false;
  // How the collection opens (#6). Collapsed: unlock steps can name missions.
  function unlockDetails() {
    const reqs = c.availability?.requires || [];
    if (!c.unlock && !reqs.length) return null;
    const d = h('details', { class: 'unlock-details', open: unlockOpen, ontoggle: () => { unlockOpen = d.open; } },
      h('summary', {}, 'How to unlock'),
      c.unlock ? h('p', { text: c.unlock }) : null,
      reqs.length ? h('ul', { class: 'conditions' }, reqs.map((t) => h('li', { text: t }))) : null);
    return d;
  }

  function renderControls() {
    const counts = statusCounts(c.items, isDone);
    clear(statusRow).append(...STATUS.map(([key, label]) => chip({ label: label || c.completion.label, count: counts[key], pressed: f.status === key, onClick: () => setF({ status: key }) })));
    const groups = c.groups || [];
    clear(groupRow).append(chip({ label: 'All groups', pressed: f.group === 'all', onClick: () => setF({ group: 'all' }) }),
      ...groups.map((g) => chip({ label: g.label, pressed: f.group === g.id, onClick: () => setF({ group: g.id }) })));
    groupRow.hidden = groups.length < 2;
    clear(areaSelect).append(h('option', { value: 'all', text: 'All areas' }),
      ...areasOf(c.items).map(({ area, count }) => h('option', { value: area, text: `${area} (${count})` })));
    areaSelect.value = f.area;
    if (areaSelect.value !== f.area) { f.area = 'all'; areaSelect.value = 'all'; }
    clearBtn.hidden = !f.q;
  }

  function row(item) {
    const done = isDone(item.id);
    const p = primarySpawn(item);
    const all = tracksLocations(item);
    const extra = all ? 0 : item.spawns.length - 1;
    const found = all ? item.spawns.filter((s) => progress.isDone(s.id)).length : 0;
    return h('li', { class: ['item', done && 'is-done'], dataset: { item: item.id } },
      h('a', { class: 'item-main', href: href('checklist', c.id, item.id) },
        thumb(item),
        h('div', { class: 'item-text' },
          ...itemTitle(item),
          all ? h('p', { class: 'item-hint', text: `Find all ${item.spawns.length} ${locationNoun(c).many}` }) : p && h('p', { class: 'item-hint', text: [p.place, p.area].filter(Boolean).join(' · ') }),
          h('div', { class: 'item-tags' },
            all && badge(`${found} of ${item.spawns.length} ${locationNoun(c).many}`),
            extra > 0 && badge(`+${extra} more ${extra > 1 ? locationNoun(c).many : locationNoun(c).one}`),
            item.spawns.some((s) => s.coords) && badge('On map', 'good')))),
      toggleButton(item, progress, { onToggle: toggle }));
  }

  function renderList() {
    const items = filterItems(c.items, f, { isDone, isRevealed: (id) => !prefs.isHidden(catalog.items.get(id)) });
    const hiddenSpoilers = items.filter((it) => prefs.isHidden(it)).length;
    set(resultLine, 
      h('span', { text: `${items.length} ${items.length === 1 ? c.itemNoun.one : c.itemNoun.many}${hiddenSpoilers ? ` · ${hiddenSpoilers} spoiler${hiddenSpoilers > 1 ? 's' : ''} hidden` : ''}` }),
      (f.q || f.group !== 'all' || f.area !== 'all' || f.status !== 'remaining') && h('button', { type: 'button', class: 'link-btn', onclick: () => { search.value = ''; setF({ q: '', group: 'all', area: 'all', status: 'remaining' }); } }, 'Reset filters'));
    if (!items.length) {
      const allDone = f.status === 'remaining' && !f.q && f.group === 'all' && f.area === 'all';
      set(list, h('li', {}, emptyState(allDone
        ? { title: `Every ${c.itemNoun.one} ${c.completion.label.toLowerCase()}!`, body: 'Nothing left on this list.', action: h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => setF({ status: 'all' }) }, 'Show all') }
        : { title: 'No matches', body: 'Try another search or clear the filters.' })));
      return;
    }
    set(list, ...items.map(row));
  }

  // Update just the rows that changed, so the list doesn't jump while ticking items off.
  function onProgress(ids) {
    renderSummary();
    renderControls();
    if (!ids) { renderList(); return; }
    for (const id of ids) {
      // Sub-step keys ("<item>::<stage>" or a location id) refresh their item's row.
      const item = catalog.items.get(id) || catalog.items.get(id.split('::')[0]) || catalog.spawns.get(id)?.item;
      const old = item && list.querySelector(`[data-item="${CSS.escape(item.id)}"]`);
      if (old && item) old.replaceWith(row(item));
    }
  }
  const unsub = [progress.subscribe(onProgress), prefs.subscribe(() => { renderList(); })];

  const el = h('div', { class: 'view view-collection' },
    pageHeader({ title: c.title, kicker: c.kicker || 'Collection', back: { href: href('checklist'), label: 'All collections' } }),
    summary,
    h('div', { class: 'toolbar' },
      h('div', { class: 'search' }, icon('search', { size: 20 }), search, clearBtn),
      h('div', { class: 'filters' }, statusRow, groupRow, h('div', { class: 'select-row' }, areaSelect))),
    resultLine,
    list,
    c.conflicts?.length ? h('details', { class: 'card conflicts' }, h('summary', {}, 'Where the guides disagree'), h('ul', { class: 'notes' }, c.conflicts.map((t) => h('li', { text: t })))) : null);

  renderSummary();
  renderControls();
  renderList();

  let sheetFor = null;
  return {
    el,
    key: `collection:${c.id}`,
    title: c.shortTitle,
    update(route) {
      const itemId = route.params[1];
      if (itemId && itemId !== sheetFor) {
        const item = catalog.items.get(itemId);
        if (!item || item.collection !== c) { go('checklist', c.id); return; }
        sheetFor = itemId;
        openSheet(item, {
          progress, mapHref,
          onToggle: (it) => (it ? toggle(it) : renderList()),
          onClose: () => { if (sheetFor === itemId) { sheetFor = null; if (location.hash === href('checklist', c.id, itemId)) back('checklist', c.id); } },
        });
      } else if (!itemId && sheetFor) {
        sheetFor = null;
        closeSheet();
      }
    },
    destroy() { unsub.forEach((u) => u()); if (sheetFor) { sheetFor = null; closeSheet(); } },
  };
}
