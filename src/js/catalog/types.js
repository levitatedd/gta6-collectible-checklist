// Shared vocabulary for every collection: the contract collection data and UI
// agree on. See docs/collections.md. Collections pick from these lists in
// their JSON; adding a new value here is a lead change, not a collection change.

// Icons a collection may use for its items and map markers (ui/icons.js).
export const ITEM_ICONS = ['car', 'watch', 'music', 'book', 'treasure', 'dive', 'poster', 'target'];

// Optional tags on a location (spawn). They change the marker and the wording.
export const LOCATION_TAGS = ['underwater', 'interior', 'rooftop', 'offshore'];

// How an item is obtained (item.acquisition.method).
export const ACQUISITION_METHODS = ['pickup', 'vehicle', 'scan', 'delivery', 'swap', 'safe', 'operation', 'reward', 'purchase', 'encounter', 'mission', 'other'];
export const ACQUISITION_LABEL = {
  pickup: 'Pick up', vehicle: 'Steal or collect the vehicle', scan: 'Scan', delivery: 'Deliver', swap: 'Swap',
  safe: 'Safe', operation: 'Criminal operation', reward: 'Reward', purchase: 'Buy', encounter: 'Encounter', mission: 'Mission', other: 'Other',
};

// Whether an item can be missed (item.availability.missable).
//   permanent: lost for this playthrough once the window closes
//   temporary: unavailable for a while, comes back later
//   no:        always obtainable once unlocked
//   unknown:   not established yet (the default when a source is unclear)
export const MISSABLE = ['permanent', 'temporary', 'no', 'unknown'];

// Which protagonist can get an item (item.character), when it matters.
export const CHARACTERS = { jason: 'Jason', lucia: 'Lucia', either: 'Jason or Lucia' };

export const PRECISIONS = ['exact', 'landmark', 'area'];

// Progress keys for item stages: "<item id>::<stage id>". IDs never contain
// ":", so these can't clash with item IDs.
export const stageKey = (itemId, stageId) => `${itemId}::${stageId}`;

export const itemIcon = (c) => c.icon || 'target';
export const locationNoun = (c) => c.locationNoun || { one: 'spot', many: 'spots' };
export const mapActionLabel = (c) => c.mapAction || `Show ${c.itemNoun.one}`;
export const subtitleOf = (item) => item.manufacturer ?? item.subtitle ?? null;

// Stages that apply to an item: the collection's stages, or the subset it names.
export function stagesOf(item) {
  const all = item.collection?.stages || [];
  return item.stages ? all.filter((s) => item.stages.includes(s.id)) : all;
}

// Every progress key a collection owns (items and their stages), e.g. for a reset.
export function progressKeys(c) {
  return c.items.flatMap((it) => [it.id, ...stagesOf(it).map((s) => stageKey(it.id, s.id)), ...(it.locationRule === 'all' ? it.spawns.map((s) => s.id) : [])]);
}

// One line on how far to trust a map position, worded for the collectible.
export function precisionNote(spawn) {
  const noun = spawn.item?.collection?.itemNoun?.one || 'item';
  switch (spawn.coords?.precision) {
    case 'exact': return spawn.verifiedInGame ? 'Exact position, checked in-game' : 'Exact position reported';
    case 'landmark': return `Approximate: marker is on the landmark, the ${noun} is nearby`;
    case 'area': return `Approximate: rough area only`;
    default: return 'No map position yet';
  }
}

// "all": every location is a required step; "any" (default): one is enough.
export const locationRule = (item) => item.locationRule || 'any';
export const tracksLocations = (item) => locationRule(item) === 'all';

// Highest chapter number any availability window mentions. Chapter pickers
// offer 1..this; we never assume how many chapters the game has.
export function maxChapter(catalog) {
  let max = 0;
  const see = (a) => { for (const k of ['fromChapter', 'untilChapter']) if (Number.isInteger(a?.[k])) max = Math.max(max, a[k]); };
  for (const c of catalog.collections) {
    see(c.availability);
    for (const it of c.items) { see(it.availability); for (const s of it.spawns) see(s.availability); }
  }
  return max;
}
