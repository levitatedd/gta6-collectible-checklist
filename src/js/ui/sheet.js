// Bottom sheet (a modal <dialog>) with the full details of one collectible.
import { h, set } from '../dom.js';
import { icon } from './icons.js';
import { badge } from './components.js';
import { thumb, itemTitle, guidesBadge, toggleButton } from './item.js';
import { prefs } from '../prefs.js';

let current = null;

export function closeSheet() {
  if (current?.open) current.close();
}

export function openSheet(item, { progress, onToggle, onClose, mapHref }) {
  closeSheet();
  const c = item.collection;
  const hidden = () => item.spoiler && !prefs.isRevealed(item.id);
  const body = h('div', { class: 'sheet-scroll' });
  const actions = h('div', { class: 'sheet-actions' });
  const head = h('div', { class: 'sheet-head' });

  const render = () => {
    set(head, thumb(item),
      h('div', { class: 'sheet-heading' }, ...itemTitle(item, { tag: 'h2' }).map((el) => { if (el?.classList?.contains('item-name')) { el.classList.add('sheet-title'); el.id = 'sheet-title'; } return el; }),
        h('div', { class: 'item-tags' },
          badge(c.groupById.get(item.group)?.label || item.group),
          progress.isDone(item.id) ? badge(`✓ ${c.completion.label}`, 'good') : badge('Not yet', 'neutral'))),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: () => dlg.close() }, icon('close')));

    if (hidden()) {
      set(body, h('div', { class: 'card prose spoiler-card' },
        h('p', { text: `This ${c.itemNoun.one} is one of the ${c.groupById.get(item.group)?.label.toLowerCase() || 'later entries'} and its name gives away part of the story.` }),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { prefs.reveal(item.id); render(); onToggle?.(null); } }, icon('eye', { size: 20 }), 'Show this spoiler')));
    } else {
      const spawns = [...item.spawns].sort((a, b) => (a.kind === 'primary' ? -1 : b.kind === 'primary' ? 1 : b.sources.length - a.sources.length));
      set(body, 
        h('h3', { text: spawns.length > 1 ? `Where to look · ${spawns.length} reported spots` : 'Where to look' }),
        spawns.length ? h('ul', { class: 'spawns' }, spawns.map((s) => h('li', { class: 'spawn', dataset: { spawn: s.id } },
          h('div', { class: 'spawn-head' },
            h('span', { class: 'spawn-place', text: s.place }),
            s.kind === 'primary' ? badge('Main spot', 'hot') : badge('Alternate'),
            guidesBadge(s)),
          h('p', { class: 'spawn-meta', text: [s.area, s.region].filter(Boolean).join(', ') || 'Area unknown' }),
          h('p', { class: 'spawn-hint', text: s.hint }),
          s.conditions.length ? h('ul', { class: 'conditions' }, s.conditions.map((t) => h('li', { text: t }))) : null,
          (s.conflicts || []).map((t) => h('p', { class: 'spawn-meta warn', text: `Conflict: ${t}` })),
          h('p', { class: 'spawn-meta' },
            s.verifiedInGame ? 'Checked in-game. ' : 'Not yet checked in-game. ',
            s.coords ? (mapHref ? h('a', { href: mapHref(s), class: 'inline-link' }, s.coords.precision === 'landmark' ? 'Show landmark on map' : 'Show on map') : 'Map position known.') : 'No map position yet.'),
          h('p', { class: 'spawn-meta' }, 'Reported by: ', s.sources.map((id) => c.sourceById.get(id)?.publisher || id).join(', '))))) : h('p', { class: 'muted', text: 'No locations known yet.' }),
        item.notes.length ? [h('h3', { text: 'Notes' }), h('ul', { class: 'notes' }, item.notes.map((t) => h('li', { text: t })))] : null,
        h('h3', { text: 'Sources' }),
        h('ul', { class: 'sources' }, item.sources.map((id) => c.sourceById.get(id)).filter(Boolean).map((s) => h('li', {},
          h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, `${s.publisher}: ${s.title}`),
          s.retrieved ? null : h('span', { class: 'muted', text: ' (not compared yet)' })))),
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
