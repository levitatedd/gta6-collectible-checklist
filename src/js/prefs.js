// Small UI preferences, stored per environment: spoiler visibility and each
// collection's last search and filters (so Back returns to the same list).
import { readJSON, writeJSON } from './storage.js';

const NAME = 'prefs';
const defaults = () => ({ schema: 1, showSpoilers: false, hideEditionExclusive: false, revealed: [], filters: {}, map: {} });

function load() {
  const raw = readJSON(NAME);
  if (!raw || typeof raw !== 'object' || raw.__malformed !== undefined || raw.schema !== 1) return defaults();
  return { ...defaults(), ...raw };
}

let state = load();
const listeners = new Set();

export const prefs = {
  get: () => state,
  update(patch) {
    state = { ...state, ...patch };
    writeJSON(NAME, state);
    listeners.forEach((fn) => fn(state));
  },
  filters(collectionId) {
    return { q: '', status: 'remaining', group: 'all', area: 'all', ...(state.filters[collectionId] || {}) };
  },
  setFilters(collectionId, f) {
    prefs.update({ filters: { ...state.filters, [collectionId]: f } });
  },
  isRevealed: (id) => state.showSpoilers || state.revealed.includes(id),
  reveal(id) { if (!state.revealed.includes(id)) prefs.update({ revealed: [...state.revealed, id] }); },
  // Collections the player wants to see: edition-exclusive ones can be hidden.
  visibleCollections: (catalog) => catalog.collections.filter((c) => !(state.hideEditionExclusive && c.availability?.editions?.length)),
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
