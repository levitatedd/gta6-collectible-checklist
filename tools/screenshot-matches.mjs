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
// dive sites, about ±150 m for land spots matched on the overview shot only,
// and about ±25 m where the guide's close-up shot was matched too
// (map-register.py --near); the label says which.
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
const LAND = 'Matched from an in-game map screenshot (about ±150 m)';
const CLOSE = 'Matched from in-game map screenshots, overview and close-up (about ±25 m)';

// Guides a collection did not cite before; added to it when first used.
export const GUIDE_SOURCES = {
  'powerpyx-randy': { publisher: 'PowerPyx', title: "GTA 6 Randy's Wish List – car locations walkthrough", url: 'https://www.powerpyx.com/gta-6-randys-wish-list-car-locations-walkthrough/' },
  'powerpyx-wyman': { publisher: 'PowerPyx', title: 'GTA 6 Find Cars for Wyman walkthrough – all Wyman car locations', url: 'https://www.powerpyx.com/gta-6-find-cars-for-wyman-walkthrough-all-wyman-car-locations/' },
  'powerpyx-styles-jason': { publisher: 'PowerPyx', title: "GTA 6 All Jason's Magazine Styles Locations", url: 'https://www.powerpyx.com/gta-6-all-jasons-magazine-styles-locations/' },
  'powerpyx-styles-lucia': { publisher: 'PowerPyx', title: "GTA 6 All Lucia's Magazine Styles Locations", url: 'https://www.powerpyx.com/gta-6-all-lucias-magazine-styles-locations/' },
};
const GUIDE_NOTE = 'Its in-game map screenshots were used only to compute our own approximate positions (tools/screenshot-matches.mjs); nothing is copied.';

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

  // Land collectibles: the guide's cursor sits beside rather than on the icon,
  // so these are about ±100 m. Checked against GTADB landmark names nearby.
  // Randy's Wish List (PowerPyx, "Randy's Wish List walkthrough")
  [['rwl-pegassi-vitello--flamingo-pkwy-villa'], 637, 3782, CLOSE, 'powerpyx-randy', 'randys-wishlist-42 + 43'],
  [['rwl-pegassi-96-infernus--crosstown-police-garage'], -832, 848, LAND, 'powerpyx-randy', 'randys-wishlist-36'],
  [['rwl-pegassi-toros--southside-showroom'], -1636, -1804, LAND, 'powerpyx-randy', 'randys-wishlist-6'],
  [['rwl-pegassi-tempesta--vespucci-island-driveway'], 480, 1328, CLOSE, 'powerpyx-randy', 'randys-wishlist-47 + 48'],
  [['rwl-ocelot-jugular--north-belville-garage'], -1408, 3038, LAND, 'powerpyx-randy', 'randys-wishlist-33'],
  [['rwl-bravado-gauntlet-hellfire--capri-hotel-parking'], -7146, 52, CLOSE, 'powerpyx-randy', 'randys-wishlist-24 + 25'],
  [['rwl-piccia-furia--vespucci-island-driveway'], 483, 1284, CLOSE, 'powerpyx-randy', 'randys-wishlist-27 + 28'],
  [['rwl-gallivanter-baller-st-d--casanova-island'], 732, 1351, CLOSE, 'powerpyx-randy', 'randys-wishlist-30 + 31'],
  // Wyman's Classic Cars (PowerPyx, "Find Cars for Wyman walkthrough")
  [['wcc-vapid-riata--key-lento-stilt-house'], -2804, -6194, CLOSE, 'powerpyx-wyman', 'find-cars-for-wyman-17 + 18'],
  [['wcc-declasse-mamba-gt--prison-farmhouse'], -4983, 2400, CLOSE, 'powerpyx-wyman', 'find-cars-for-wyman-26 + 27'],
  [['wcc-declasse-mamba-gt--moreau-broken-bridge'], -3419, 8353, CLOSE, 'powerpyx-wyman', 'find-cars-for-wyman-35 + 36'],
  [['wcc-reynolds-kit-car--capri-garage'], -7433, 605, CLOSE, 'powerpyx-wyman', 'find-cars-for-wyman-47 + 48'],
  [['wcc-reynolds-kit-car--casanova-island-gate'], 829, 1388, CLOSE, 'powerpyx-wyman', 'find-cars-for-wyman-53 + 54'],
  // Luxury Watches (PowerPyx, "All Luxury Watches")
  [['lw-novak-laurent-argonaut-steel-gray--yellow-house-clovis-way'], -7077, 452, CLOSE, 'powerpyx', 'luxury-watches-22 + 21'],
  [['lw-bg-ark-royal-ashore-white-gold-emerald--waterfront-villa-coconut-cove-ct'], -7361, 283, CLOSE, 'powerpyx', 'luxury-watches-26 + 25'],
  [['lw-crowex-ambassador-platinum-diamond--mansion-coconut-cove-ct'], -7431, 444, CLOSE, 'powerpyx', 'luxury-watches-30 + 29'],
  [['lw-bg-ark-royal-ashore-steel-blue--capsized-yacht'], -8355, -328, CLOSE, 'powerpyx', 'luxury-watches-34 + 31'],
  [['lw-novak-laurent-argonaut-platinum-diamond--kamar-devon-community-center'], -1702, -1978, LAND, 'powerpyx', 'luxury-watches-41'],
  [['lw-novak-laurent-argonaut-platinum-sapphire--mansion-ocean-sound-rd'], -451, -2786, CLOSE, 'powerpyx', 'luxury-watches-53 + 52'],
  [['lw-crowex-ambassador-rose-gold-turquoise--terminal-e-storage-room'], 218, -328, LAND, 'powerpyx', 'luxury-watches-57'],
  [['lw-novak-laurent-argonaut-rose-gold-blue--augie-s-accounting-solutions'], -1066, 758, LAND, 'powerpyx', 'luxury-watches-78'],
  [['lw-bg-ark-royal-quantum-titanium-blue--mansion-garage-delamore-dr'], 883, 2395, CLOSE, 'powerpyx', 'luxury-watches-99 + 98'],
  [['lw-crowex-octane-orca--kingpin-bowling-back-room'], -6375, 3201, CLOSE, 'powerpyx', 'luxury-watches-118 + 117'],
  [['lw-crowex-ambassador-sprunk--lakeside-cabin'], -1918, 6994, CLOSE, 'powerpyx', 'luxury-watches-122 + 121'],
  // Magazines, Books & Comics (PowerPyx, "All Magazines, Books & Comics")
  [['mbc-bombazo--247-hamlet', 'mbc-special-friends-force--247-hamlet', 'mbc-body-copy--247-hamlet'], -2232, -3187, CLOSE, 'powerpyx-reading', 'location-94 + 95'],
  [['mbc-drive-shaft--xero-food-mart-southside', 'mbc-peche--xero-food-mart-southside'], -1798, -2122, LAND, 'powerpyx-reading', 'location-107'],
  [['mbc-high-rollerz--tequesta-retreat-gazebo'], -282, -810, CLOSE, 'powerpyx-reading', 'location-113 + 114'],
  [['mbc-passion-b-c--little-cuba-motel'], -1138, 236, LAND, 'powerpyx-reading', 'location-117'],
  [['mbc-ratface--ron-stop-n-snack-little-cuba'], -1072, 206, LAND, 'powerpyx-reading', 'location-122'],
  [['mbc-ashes-of-glory--la-perle-house'], -880, 1568, LAND, 'powerpyx-reading', 'location-126'],
  [['mbc-children-of-wizard-wang--dr-froogal'], -442, 1844, LAND, 'powerpyx-reading', 'location-173'],
  [['mbc-lethal-by-design--ocean-beach-apartment'], 1490, 1178, LAND, 'powerpyx-reading', 'location-178'],
  [['mbc-two-pricks-in-the-bush--capri-house'], -7424, 547, CLOSE, 'powerpyx-reading', 'location-145 + 146'],
  [['mbc-endowed--leaf-links-house'], 535, 2876, CLOSE, 'powerpyx-reading', 'location-136 + 137'],
  [['mbc-manly-gaze--scrumpys-orchard'], -5831, 5259, CLOSE, 'powerpyx-reading', 'location-156 + 157'],
  [['mbc-trigger-happy--millport-logging-camp'], -1426, 6805, CLOSE, 'powerpyx-reading', 'location-169 + 170'],
  // Book Swaps (PowerPyx, "All Book Swap Locations")
  [['bs-thighlander-a-tale-of-true-scotsmen--southside'], -1972, -2020, LAND, 'powerpyx-swaps', 'book-swaps-guide-3-1'],
  [['bs-humanity-vs-space--ambrosia'], -2683, 4401, CLOSE, 'powerpyx-swaps', 'book-swaps-guide-6-1 + 2'],
  // Style Magazines (PowerPyx, Jason's and Lucia's magazine styles)
  [['sty-platinum-undercut-mullet--stilt-beach-house-off-ignatius-road'], -6973, 3746, CLOSE, 'powerpyx-styles-jason', 'jasons-magazine-styles-45 + 44'],
  [['sty-van-dyke--decor-plaza'], -256, 2180, LAND, 'powerpyx-styles-jason', 'jasons-magazine-styles-38'],
  [['sty-green-red-shards-buzz-cut--alley-beside-mrs-bs'], -1840, -2452, LAND, 'powerpyx-styles-jason', 'jasons-magazine-styles-17'],
  [['sty-light-blonde-wavy-spikes--waterfront-mansion-ocean-sound-road'], -346, -2583, CLOSE, 'powerpyx-styles-jason', 'jasons-magazine-styles-26 + 27'],
  [['sty-lumberjack--trailer-on-nw-22nd-place'], -2621, 658, CLOSE, 'powerpyx-styles-jason', 'jasons-magazine-styles-31 + 30'],
  [['sty-rose-buzz-cut--small-house-on-nw-26th-street'], -2652, 464, CLOSE, 'powerpyx-styles-jason', 'jasons-magazine-styles-35 + 34'],
  [['sty-pop-star--building-east-of-the-car-park'], -5236, -7272, CLOSE, 'powerpyx-styles-lucia', 'lucias-magazine-styles-04 + 01'],
  [['sty-high-bun-mymy-clip--waterfront-mansion-coconut-cove-court'], -7362, 293, CLOSE, 'powerpyx-styles-lucia', 'lucias-magazine-styles-11 + 10'],
  [['sty-rose-high-twin-buns--apartment-5-mirimar-dr'], -982, 1502, LAND, 'powerpyx-styles-lucia', 'lucias-magazine-styles-27'],
  [['sty-tiger-eyes--lot6-building'], -472, 1808, LAND, 'powerpyx-styles-lucia', 'lucias-magazine-styles-35'],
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
      const listed = (g) => c.sources.some((src) => src.id === g);
      for (const g of guide.split(' ')) if (!listed(g) && GUIDE_SOURCES[g] && guide.split(' ').length === 1) c.sources.push({ id: g, ...GUIDE_SOURCES[g], retrieved: today, note: GUIDE_NOTE });
      const ref = guide.split(' ').find(listed);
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
