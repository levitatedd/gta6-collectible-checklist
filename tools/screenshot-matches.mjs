// Positions matched from guide map screenshots (#60, third pass).
//
// PowerPyx's guides show the in-game pause map with the cursor on each
// collectible. tools/map-register.py matches the coastline and land shapes in
// such a screenshot to the GTADB base map (CC BY 4.0, same leonida-m system)
// and reads off the point under the cursor. We store only our own computed
// coordinates: no screenshots, marker data or guide text are copied.
//
// Every position here is `area` precision with source `atlasvi-derived`, never
// `exact`, and stays verifiedInGame: false. Uncertainty is about ±50 m for
// screenshots where the icon sits under the cursor (dive sites) and up to
// ±200 m where the guide's cursor is beside the icon; the label says which.
//
//   node tools/screenshot-matches.mjs        apply to the catalog files
//
// Unlike the GTADB matches, these overwrite earlier `atlasvi-derived`
// positions, which were read from written directions and are less precise.
import { writeFileSync } from 'node:fs';
import { loadCatalogFiles } from './catalog-files.mjs';
import { DERIVED_SOURCE } from './gtadb-landmark-matches.mjs';

const KT = (site, names) => names.map((n) => `kt-${site}-${n}--dive-site`);
const DIVE = 'Matched from an in-game map screenshot (about ±50 m)';

// [location ids, x, y, label, guide source ids (first one the collection lists), guide image]
export const SCREENSHOT = [
  // Underwater Discoveries (PowerPyx, "All 33 Underwater Discoveries")
  [['ud-burg-facility-1--site'], -8782, -6755, DIVE, 'powerpyx-underwater', 'location-1'],
  [['ud-wrecked-galleon--site'], -4300, -8153, DIVE, 'powerpyx-underwater', 'location-3'],
  [['ud-downed-private-jet--site'], -3280, -7967, DIVE, 'powerpyx-underwater', 'location-5'],
  [['ud-coral-farm--site'], -3868, -7565, DIVE, 'powerpyx-underwater', 'location-7'],
  [['ud-nuestra-senora-de-las-etica-laxa--site', ...KT('etica-laxa', ['ancient-snuff-box', 'battered-doubloon', 'ceremonial-spoon', 'golden-chalice', 'golden-pendant'])],
    -3226, -7505, DIVE, 'powerpyx-underwater powerpyx-kenton', 'location-9'],
  [['ud-nuestra-senora-de-la-noche--site', ...KT('noche', ['antique-candlestick', 'dragon-pipe', 'ivory-saint', 'pewter-gauntlet', 'purple-gemstone', 'serpentine-statue', 'stained-doubloon'])],
    -2626, -7157, DIVE, 'powerpyx-underwater powerpyx-kenton', 'location-11'],
  [['ud-sunken-fishing-vessel--site'], -2410, -7025, DIVE, 'powerpyx-underwater', 'location-13'],
  [['ud-nuestra-senora-lujuriosa--site', ...KT('lujuriosa', ['ceremonial-bowl', 'ceremonial-knife', 'golden-llama', 'golden-statuette', 'jade-lobe-tankard', 'shiny-doubloon'])],
    -2770, -6905, DIVE, 'powerpyx-underwater powerpyx-kenton', 'location-15'],
  [['ud-urca-de-cinco-torres--site', ...KT('cinco-torres', ['ancient-ceremonial-mask', 'ceremonial-plate', 'golden-glove', 'jade-eye-cup', 'rusty-doubloon', 'sacred-necklace'])],
    -2566, -6809, DIVE, 'powerpyx-underwater powerpyx-kenton', 'location-17'],
  [['ud-wrecked-submarine--site'], -1504, -7079, DIVE, 'powerpyx-underwater', 'location-19'],
  [['ud-urca-de-santa-sierra--site', ...KT('santa-sierra', ['brass-spyglass', 'dividing-compass', 'ornate-pocket-watch', 'santa-sierra-bell', 'silver-hip-flask', 'worn-doubloon'])],
    -1858, -7019, DIVE, 'powerpyx-underwater powerpyx-kenton', 'location-21'],
  [['ud-burg-facility-5--site'], -1426, -6875, DIVE, 'powerpyx-underwater', 'location-23'],
  [['ud-sunken-passenger-jet--site'], -754, -6593, DIVE, 'powerpyx-underwater', 'location-25'],
  [['ud-old-shipwreck--site'], -784, -6365, DIVE, 'powerpyx-underwater', 'location-27'],
  [['ud-submerged-fishing-boat--site'], -928, -6251, DIVE, 'powerpyx-underwater', 'location-29'],
  [['ud-freighter-wreck--site'], -1276, -6191, DIVE, 'powerpyx-underwater', 'location-31'],
  [['ud-sunken-helicopter--site'], -1456, -5975, DIVE, 'powerpyx-underwater', 'location-33'],
  [['ud-wrecked-sailing-ship--site'], -994, -5747, DIVE, 'powerpyx-underwater', 'location-35'],
  [['ud-sunken-yacht--site'], -1390, -5669, DIVE, 'powerpyx-underwater', 'location-37'],
  [['ud-sailboat-wreck--site'], -580, -5465, DIVE, 'powerpyx-underwater', 'location-39'],
  [['ud-sunken-fighter-plane--site'], -1084, -5465, DIVE, 'powerpyx-underwater', 'location-41'],
  [['ud-nuestra-senora-del-ocio--site'], -478, -5279, DIVE, 'powerpyx-underwater', 'location-43'],
  [['ud-underwater-hotel--site'], -2998, -6281, DIVE, 'powerpyx-underwater', 'location-45'],
  [['ud-trolley-car-reefs--site'], -4288, -5831, DIVE, 'powerpyx-underwater', 'location-47'],
  [['ud-burg-facility-4--site'], -7642, -4805, DIVE, 'powerpyx-underwater', 'location-49'],
  [['ud-leonida-bay-carcass--site'], -5884, -3755, DIVE, 'powerpyx-underwater', 'location-51'],
  [['ud-bobcat-key-carcass--site'], -5758, -2975, DIVE, 'powerpyx-underwater', 'location-53'],
  [['ud-aquatic-bones--site'], -7492, -2831, DIVE, 'powerpyx-underwater', 'location-55'],
  [['ud-capri-sound-carcass--site'], -7768, -515, DIVE, 'powerpyx-underwater', 'location-57'],
  [['ud-burg-facility-3--site'], -9694, 3349, DIVE, 'powerpyx-underwater', 'location-59'],
  [['ud-selfie-circle--site'], -7996, 1951, DIVE, 'powerpyx-underwater', 'location-61'],
  [['ud-kraken-sculpture--site'], 2450, -1745, DIVE, 'powerpyx-underwater', 'location-63'],
  [['ud-burg-facility-2--site'], 854, 5497, DIVE, 'powerpyx-underwater', 'location-65'],
  // Kenton's Treasures sets that are not also underwater discoveries (PowerPyx, "All Kenton Sets")
  [KT('bobcat', ['astrolabe', 'captains-whistle', 'ceramic-pirate', 'ivory-sundial', 'naval-hourglass', 'pirates-buckle']),
    -7084, -2621, DIVE, 'powerpyx-kenton', 'kenton-set-location-1'],
  [KT('belpoint', ['ancient-bracelet', 'ancient-ingot', 'avian-plate', 'golden-fish', 'lovers-grail']),
    -7552, -917, DIVE, 'powerpyx-kenton', 'kenton-set-location-2'],
];

export function applyScreenshots({ index, collections }, today) {
  const spawnIndex = new Map();
  for (const { id } of index.collections) for (const item of collections[id].items) for (const s of item.spawns) spawnIndex.set(s.id, { id, s });
  const changed = new Set();
  for (const [ids, x, y, label, guide] of SCREENSHOT) {
    for (const spawnId of ids) {
      const hit = spawnIndex.get(spawnId);
      if (!hit) throw new Error(`Unknown location ${spawnId}`);
      const c = collections[hit.id];
      // A shared dive site cites whichever of the guides its collection lists.
      const ref = guide.split(' ').find((g) => c.sources.some((src) => src.id === g));
      if (!ref) throw new Error(`${spawnId}: none of ${guide} is a source of ${hit.id}`);
      const next = { system: 'leonida-m', x, y, precision: 'area', landmark: label, source: 'atlasvi-derived', sourceRef: ref };
      if (JSON.stringify(hit.s.coords) === JSON.stringify(next)) continue;
      hit.s.coords = next;
      let src = c.sources.find((s) => s.id === 'atlasvi-derived');
      if (!src) c.sources.push(src = { ...DERIVED_SOURCE });
      Object.assign(src, { ...DERIVED_SOURCE, retrieved: today });
      changed.add(hit.id);
    }
  }
  for (const id of changed) { collections[id].revision += 1; collections[id].updated = today; }
  return changed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = loadCatalogFiles();
  const changed = applyScreenshots(files, new Date().toISOString().slice(0, 10));
  for (const id of changed) {
    const entry = files.index.collections.find((e) => e.id === id);
    writeFileSync(new URL(`../src/data/${entry.file}`, import.meta.url), `${JSON.stringify(files.collections[id], null, 1)}\n`);
  }
  console.log(`Updated: ${[...changed].join(', ') || 'nothing'}`);
}
