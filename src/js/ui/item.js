// Shared pieces for showing a collectible: thumbnail, title, status toggle,
// and the details sheet. Used by the checklist and (later) the map.
import { h } from '../dom.js';
import { icon } from './icons.js';
import { badge } from './components.js';
import { prefs } from '../prefs.js';

const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export function thumb(item) {
  return h('span', { class: ['item-thumb', `tone-${(hash(item.manufacturer || item.name) % 4) + 1}`], 'aria-hidden': 'true' },
    icon(item.collection?.category === 'vehicles' ? 'car' : 'target', { size: 28 }));
}

export function displayName(item) {
  return prefs.isRevealed(item.id) || !item.spoiler ? item.name : 'Hidden spoiler';
}

export function itemTitle(item, { tag = 'p' } = {}) {
  const hidden = item.spoiler && !prefs.isRevealed(item.id);
  return [
    item.manufacturer && !hidden ? h('p', { class: 'item-maker', text: item.manufacturer }) : hidden ? h('p', { class: 'item-maker', text: item.collection.groupById.get(item.group)?.label || 'Spoiler' }) : null,
    h(tag, { class: ['item-name', hidden && 'is-hidden'] }, hidden ? 'Hidden spoiler' : item.name),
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
