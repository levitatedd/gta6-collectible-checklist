// Checklist tab: every collection. A single collection opens directly below
// its card so the list is one tap away.
import { h, set } from '../dom.js';
import { pageHeader } from '../ui/components.js';
import { collectionCard } from './home.js';
import { prefs } from '../prefs.js';
import { missablesCard } from './missables.js';

export function createChecklistIndex({ catalog, progress }) {
  const el = h('div', { class: 'view' });
  const render = () => {
    const cols = prefs.visibleCollections(catalog);
    const hidden = catalog.collections.length - cols.length;
    set(el,
      pageHeader({ title: 'Checklist', kicker: `${cols.length} collection${cols.length === 1 ? '' : 's'}` }),
      h('div', { class: 'grid grid-cards' }, cols.map((c) => collectionCard(c, progress))),
      (() => { const m = missablesCard(catalog, progress); return m && h('div', { class: 'grid grid-cards missables-entry' }, m); })(),
      hidden ? h('p', { class: 'fineprint', text: `${hidden} edition-exclusive collection${hidden === 1 ? ' is' : 's are'} hidden. Change this in Settings.` }) : null,
      h('p', { class: 'fineprint', text: 'More collections will be added as their locations are researched.' }));
  };
  render();
  const unsubs = [progress.subscribe(render), prefs.subscribe(render)];
  const unsub = () => unsubs.forEach((u) => u());
  return { el, key: 'checklist', title: 'Checklist', destroy: unsub };
}
