// Shared pieces for showing a collectible: thumbnail, title, status toggle,
// and the details sheet. Used by the checklist and (later) the map.
import { h } from '../dom.js';
import { icon } from './icons.js';
import { badge } from './components.js';
import { prefs } from '../prefs.js';
import { itemIcon, subtitleOf, mapActionLabel, precisionNote, ACQUISITION_LABEL } from '../catalog/types.js';

const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export function thumb(item) {
  return h('span', { class: ['item-thumb', `tone-${(hash(subtitleOf(item) || item.name) % 4) + 1}`], 'aria-hidden': 'true' },
    icon(itemIcon(item.collection || {}), { size: 28 }));
}

export function displayName(item) {
  const why = prefs.hiddenReason(item);
  return why === 'chapter' ? `Later chapter` : why ? 'Hidden spoiler' : item.name;
}

export function itemTitle(item, { tag = 'p' } = {}) {
  const why = prefs.hiddenReason(item);
  const hidden = why !== null;
  return [
    subtitleOf(item) && !hidden ? h('p', { class: 'item-maker', text: subtitleOf(item) }) : hidden ? h('p', { class: 'item-maker', text: item.collection.groupById.get(item.group)?.label || 'Spoiler' }) : null,
    h(tag, { class: ['item-name', hidden && 'is-hidden'] }, displayName(item)),
  ];
}

export function primarySpawn(item) {
  return item.spawns.find((s) => s.kind === 'primary') || item.spawns[0] || null;
}

export function guidesBadge(spawn) {
  const n = spawn.sources.length;
  return n > 1 ? badge(`${n} guides`, 'good', `Reported by ${n} guides`) : badge('1 guide', 'warn', 'Reported by a single guide only');
}

export function toggleButton(item, progress, { onToggle, compact = true } = {}) {
  const c = item.collection.completion;
  const done = progress.isDone(item.id);
  const name = displayName(item);
  const btn = h('button', {
    type: 'button', class: compact ? 'toggle' : ['btn', 'btn-done', 'btn-block', !done && 'btn-primary'], 'aria-pressed': done ? 'true' : 'false',
    'aria-label': compact ? `${c.label}: ${name}` : null, dataset: { toggle: item.id },
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); onToggle(item); },
  }, compact
    ? [h('span', { class: 'toggle-box' }, icon('check', { size: 22 })), h('span', { class: 'toggle-label', text: done ? c.label : 'To do' })]
    : [icon(done ? 'check' : 'target', { size: 20 }), done ? `${c.label} · tap to undo` : c.action]);
  return btn;
}

// The map action for one location: a prominent button labelled for the
// collectible ("Show car", "Show wreck"), with how precise the marker is
// right beside it. Locations without a position get a plain note instead.
export function mapAction(spawn, href) {
  const c = spawn.item.collection;
  if (!spawn.coords) {
    return h('p', { class: 'map-action map-action-none', dataset: { mapAction: 'none' } }, icon('pin', { size: 18 }), h('span', { text: 'No map position yet' }));
  }
  const approx = spawn.coords.precision !== 'exact';
  return h('div', { class: 'map-action' },
    href
      ? h('a', { class: ['btn', 'btn-map'], href: href(spawn), dataset: { mapAction: spawn.id }, 'aria-label': `${mapActionLabel(c)}: ${spawn.place}, on the map` },
        icon('map', { size: 20 }), h('span', { text: mapActionLabel(c) }))
      : null,
    h('p', { class: ['map-action-note', approx && 'is-approx'] }, approx ? badge('Approximate', 'warn') : badge('Exact', 'good'), h('span', { text: ` ${precisionNote(spawn).replace(/^Approximate: /, '')}` })));
}

// How an item is obtained, and when: chapter window, missability, editions.
export function acquisitionBlock(item) {
  const a = item.acquisition;
  const av = item.availability;
  if (!a && !av) return null;
  return h('div', { class: 'card acquisition' },
    a && h('p', {}, h('strong', { text: `${ACQUISITION_LABEL[a.method]}: ` }), a.text),
    a?.requires?.length ? h('ul', { class: 'conditions' }, a.requires.map((t) => h('li', { text: t }))) : null,
    av && h('div', { class: 'item-tags' }, availabilityBadges(av)),
    av?.requires?.length ? h('ul', { class: 'conditions' }, av.requires.map((t) => h('li', { text: t }))) : null,
    av?.note && h('p', { class: 'muted', text: av.note }));
}

export function availabilityBadges(av) {
  const chapters = av.fromChapter && av.untilChapter ? (av.fromChapter === av.untilChapter ? `Chapter ${av.fromChapter} only` : `Chapters ${av.fromChapter}–${av.untilChapter}`)
    : av.fromChapter ? `From chapter ${av.fromChapter}` : av.untilChapter ? `Until chapter ${av.untilChapter}` : null;
  const miss = { permanent: ['Missable', 'hot'], temporary: ['Temporarily unavailable at times', 'warn'], no: null, unknown: ['Missable? Unknown', 'neutral'] }[av.missable];
  return [
    chapters && badge(chapters),
    miss && badge(miss[0], miss[1]),
    ...(av.editions || []).map((e) => badge(e, 'warn', `Only in ${e}`)),
  ].filter(Boolean);
}
