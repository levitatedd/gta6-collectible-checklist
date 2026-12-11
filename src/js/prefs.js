// Small UI preferences, stored per environment: spoiler visibility and each
// collection's last search and filters (so Back returns to the same list).
import { readJSON, writeJSON } from './storage.js';

const NAME = 'prefs';
const defaults = () => ({ schema: 1, showSpoilers: false, hideEditionExclusive: false, chapter: null, hideLaterChapters: true, revealed: [], filters: {}, map: {}, lastCollection: null });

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
  // Spoiler protection (#6). An item is hidden when it is marked as a story
  // spoiler, or when the player has set their chapter and the item only
  // turns up in a later one. Revealing an item (or Show spoilers) shows both.
  laterChapter(item) {
    const from = item.availability?.fromChapter ?? item.collection?.availability?.fromChapter ?? null;
    return Number.isInteger(state.chapter) && Number.isInteger(from) && from > state.chapter ? from : null;
  },
  hiddenReason(item) {
    if (!item || prefs.isRevealed(item.id)) return null;
    if (item.spoiler) return 'story';
    if (state.hideLaterChapters && prefs.laterChapter(item)) return 'chapter';
    return null;
  },
  isHidden: (item) => prefs.hiddenReason(item) !== null,
  reveal(id) { if (!state.revealed.includes(id)) prefs.update({ revealed: [...state.revealed, id] }); },
  // Collections the player wants to see: edition-exclusive ones can be hidden.
  visibleCollections: (catalog) => catalog.collections.filter((c) => !(state.hideEditionExclusive && c.availability?.editions?.length)),
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
