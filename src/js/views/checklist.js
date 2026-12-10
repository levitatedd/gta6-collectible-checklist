import { h } from '../dom.js';
import { pageHeader, emptyState } from '../ui/components.js';

export function renderChecklist() {
  return h('div', { class: 'view' },
    pageHeader({ title: 'Checklist', kicker: 'Collections' }),
    emptyState({ title: 'Nothing to track yet', body: 'Verified collections will be listed here.' }));
}
