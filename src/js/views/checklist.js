// Checklist tab: every collection. A single collection opens directly below
// its card so the list is one tap away.
import { h, set } from '../dom.js';
import { pageHeader } from '../ui/components.js';
import { collectionCard } from './home.js';

export function createChecklistIndex({ catalog, progress }) {
  const el = h('div', { class: 'view' });
  const render = () => set(el, 
    pageHeader({ title: 'Checklist', kicker: `${catalog.collections.length} collection${catalog.collections.length === 1 ? '' : 's'}` }),
    h('div', { class: 'grid grid-cards' }, catalog.collections.map((c) => collectionCard(c, progress))),
    h('p', { class: 'fineprint', text: 'More collections will be added as their locations are researched.' }));
  render();
  const unsub = progress.subscribe(render);
  return { el, key: 'checklist', title: 'Checklist', destroy: unsub };
}
