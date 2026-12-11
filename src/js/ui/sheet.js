// Bottom sheet (a modal <dialog>) with the full details of one collectible.
import { h, set } from '../dom.js';
import { icon } from './icons.js';
import { badge } from './components.js';
import { thumb, itemTitle, guidesBadge, toggleButton, mapAction, acquisitionBlock, availabilityBadges } from './item.js';
import { prefs } from '../prefs.js';
import { stagesOf, stageKey, tracksLocations, locationNoun, CHARACTERS } from '../catalog/types.js';

// A small tick for a sub-step (a stage, or one required location). Sub-steps
// are stored in the same progress record but never count towards completion.
function stepTick(progress, key, label) {
  const done = progress.isDone(key);
  return h('button', { type: 'button', class: 'step-tick', 'aria-pressed': done ? 'true' : 'false', dataset: { step: key }, onclick: () => progress.toggle(key) },
    h('span', { class: 'toggle-box' }, icon('check', { size: 18 })), h('span', { text: label }));
}

let current = null;

export function closeSheet() {
  if (current?.open) current.close();
}

export function openSheet(item, { progress, onToggle, onClose, mapHref }) {
  closeSheet();
  const c = item.collection;
  const hidden = () => prefs.isHidden(item);
  const body = h('div', { class: 'sheet-scroll' });
  const actions = h('div', { class: 'sheet-actions' });
  const head = h('div', { class: 'sheet-head' });

  const render = () => {
    set(head, thumb(item),
      h('div', { class: 'sheet-heading' }, ...itemTitle(item, { tag: 'h2' }).map((el) => { if (el?.classList?.contains('item-name')) { el.classList.add('sheet-title'); el.id = 'sheet-title'; } return el; }),
        h('div', { class: 'item-tags' },
          badge(c.groupById.get(item.group)?.label || item.group),
          item.character ? badge(CHARACTERS[item.character], 'neutral', 'Who can get it') : null,
          progress.isDone(item.id) ? badge(`✓ ${c.completion.label}`, 'good') : badge('Not yet', 'neutral'))),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: () => dlg.close() }, icon('close')));

    if (hidden()) {
      const later = prefs.hiddenReason(item) === 'chapter' ? prefs.laterChapter(item) : null;
      set(body, h('div', { class: 'card prose spoiler-card' },
        h('p', { text: later
          ? `This ${c.itemNoun.one} turns up from chapter ${later}, after the chapter you're on. Its details are hidden so they don't spoil what's ahead.`
          : `This ${c.itemNoun.one} is one of the ${c.groupById.get(item.group)?.label.toLowerCase() || 'later entries'} and its name gives away part of the story.` }),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { prefs.reveal(item.id); render(); onToggle?.(null); } }, icon('eye', { size: 20 }), 'Show this spoiler')));
    } else {
      const all = tracksLocations(item);
      const kindRank = { primary: 0, required: 1, alternate: 2 };
      const spawns = [...item.spawns].sort((a, b) => kindRank[a.kind] - kindRank[b.kind] || (all ? 0 : b.sources.length - a.sources.length));
      const noun = locationNoun(c);
      const stages = stagesOf(item);
      const ticked = all ? spawns.filter((s) => progress.isDone(s.id)).length : 0;
      set(body,
        acquisitionBlock(item),
        stages.length ? [h('h3', { text: 'Steps' }), h('div', { class: 'steps' }, stages.map((st) => stepTick(progress, stageKey(item.id, st.id), st.label)))] : null,
        h('h3', { text: all ? `Find all ${spawns.length} ${noun.many} · ${ticked} found` : spawns.length > 1 ? `Where to look · ${spawns.length} reported ${noun.many}` : 'Where to look' }),
        spawns.length ? h('ul', { class: 'spawns' }, spawns.map((s) => h('li', { class: 'spawn', dataset: { spawn: s.id } },
          h('div', { class: 'spawn-head' },
            h('span', { class: 'spawn-place', text: s.place }),
            s.kind === 'primary' ? badge('Main spot', 'hot') : s.kind === 'alternate' ? badge('Alternate') : null,
            (s.tags || []).map((t) => badge(t[0].toUpperCase() + t.slice(1))),
            guidesBadge(s)),
          h('p', { class: 'spawn-meta', text: [s.area, s.region].filter(Boolean).join(', ') || 'Area unknown' }),
          h('p', { class: 'spawn-hint', text: s.hint }),
          s.availability ? h('div', { class: 'item-tags' }, availabilityBadges(s.availability)) : null,
          s.conditions.length ? h('ul', { class: 'conditions' }, s.conditions.map((t) => h('li', { text: t }))) : null,
          (s.conflicts || []).map((t) => h('p', { class: 'spawn-meta warn', text: `Conflict: ${t}` })),
          mapAction(s, mapHref),
          all ? stepTick(progress, s.id, `Found this ${noun.one}`) : null,
          h('p', { class: 'spawn-meta spawn-verify', text: s.verifiedInGame ? 'Checked in-game.' : 'Not yet checked in-game.' })))) : h('p', { class: 'muted', text: `No ${noun.many} known yet.` }),
        (item.conflicts || []).length ? h('div', { class: 'card conflicts-inline' }, item.conflicts.map((t) => h('p', { class: 'warn', text: `Guides disagree: ${t}` }))) : null,
        item.notes.length ? [h('h3', { text: 'Notes' }), h('ul', { class: 'notes' }, item.notes.map((t) => h('li', { text: t })))] : null,
        // Guide names and links live in Settings › Sources (#23); the sheet
        // keeps only the confidence signals above.
        h('p', { class: 'fineprint sheet-sources' }, 'Guides and credits for this list are in ', h('a', { href: '#/settings?section=sources', dataset: { sourcesLink: '' } }, 'Settings › Sources'), '.'),
      );
    }
    set(actions, toggleButton(item, progress, { compact: false, onToggle: (it) => { onToggle(it); render(); } }));
  };

  const dlg = h('dialog', { class: 'sheet', 'aria-labelledby': 'sheet-title' }, h('div', { class: 'sheet-grabber', 'aria-hidden': 'true' }), head, body, actions);
  render();
  dlg.addEventListener('close', () => { dlg.remove(); if (current === dlg) current = null; onClose?.(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // tap on backdrop
  const unsub = progress.subscribe(() => dlg.open && render());
  dlg.addEventListener('close', unsub);
  document.body.append(dlg);
  current = dlg;
  dlg.showModal();
  body.scrollTop = 0;
  return dlg;
}
