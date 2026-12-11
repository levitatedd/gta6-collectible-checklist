// Map filter rules, kept free of the DOM so they can be unit tested.
//
// Services are non-collectible supporting locations (e.g. Wyman's scrapyard,
// Kenton's shop). They never count toward progress. A service shows when the
// Services toggle is on and at least one collection it serves is on screen:
// with All, every visible collection; otherwise only the chosen one. Services
// for hidden collections never show.
//
// The saved preference key stays `places` so earlier saved choices still apply.

export const DEFAULT_MAP_PREFS = Object.freeze({ hideDone: false, collections: 'all', places: true });

export function servesContext(place, { collection, shownIds }) {
  const shown = shownIds instanceof Set ? shownIds : new Set(shownIds);
  return place.collections.some((id) => shown.has(id) && (collection === 'all' || collection === id));
}

export function serviceVisible(place, { services, collection, shownIds }) {
  return Boolean(services) && servesContext(place, { collection, shownIds });
}

// Choosing All shows every visible collection and leaves the utility toggles
// (Hide completed, Services) exactly as they were.
export function selectAll(state) {
  return { ...state, collections: 'all' };
}

// Tapping a collection chip picks it; tapping the picked one again goes back to All.
export function toggleCollection(state, id, collectionCount) {
  return { ...state, collections: state.collections === id && collectionCount > 1 ? 'all' : id };
}
