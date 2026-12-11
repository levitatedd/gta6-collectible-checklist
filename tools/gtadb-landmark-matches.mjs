// Applies reviewed GTADB landmark matches to catalog locations (#60).
//
// Run by hand after reviewing a new GTADB commit:
//   git -C <gtadb clone> show 0c55afbca06c:map/data/6/landmarks.json > /tmp/landmarks.json
//   node tools/gtadb-landmark-matches.mjs /tmp/landmarks.json
//
// Each match below was reviewed by hand against the guides' place names in the
// collection files (docs/map-coverage.md explains the rules). GTADB landmarks
// are CC BY 4.0 and already use the leonida-m system, so no transform is needed.
// Only locations whose coords are null are filled; existing coords are left alone.
// `landmark`: the item is at or directly beside the named place.
// `area`: the guide places it near the landmark (e.g. "house west of …").
import { readFileSync, writeFileSync } from 'node:fs';
import { loadCatalogFiles } from './catalog-files.mjs';

export const GTADB_COMMIT = '0c55afbca06c05f59201f0faffe79a688c027a23';

export const GTADB_SOURCE = {
  id: 'gtadb-landmarks', publisher: 'GTADB', title: 'GTA VI Landmarks Data (CC BY 4.0)', url: 'https://map.gtadb.org',
  retrieved: null, license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  note: 'Marker positions for named landmarks, from github.com/rolux/gtadb.org (map/data/6/landmarks.json). Positions are the landmark, not the exact spot.',
};
const ADDED_NOTE = `Positions added for #60 come from commit ${GTADB_COMMIT.slice(0, 12)}; "area" positions mark a nearby landmark the guides use for directions.`;

export const MATCHES = [
  // Book Swaps
  ['bs-badlands-revenge-ride-like-hell--capri', 'L3844', 'landmark'],
  // Luxury Watches
  ['lw-novak-laurent-haute-grandeur-gold-white--apartment-beside-farmacia-tu-salud', 'L3078', 'landmark'],
  ['lw-bg-ark-royal-ashore-rose-gold-blue--trap-house-by-xero-car-wash', 'L6211', 'landmark'],
  // Magazines, Books & Comics
  ['mbc-orca-a-whole-different-animal--chickys-tiki-bar', 'L4813', 'landmark'],
  ['mbc-remote-strike-a-modern-military-memoir--southwind-dock', 'L4813', 'area'],
  ['mbc-dicked-down-in-deep-space--coastal-auto-care', 'L3492', 'area'],
  ['mbc-dicked-down-in-deep-space--lost-vista-trailers', 'L1062', 'landmark'],
  ['mbc-off-the-hook--wasteland-off-road', 'L960', 'landmark'],
  ['mbc-peche--marbles-key-lento', 'L1315', 'landmark'],
  ['mbc-foiled--belville-police', 'L3870', 'landmark'],
  ['mbc-the-cowboys-prayer-is-to-die-young--grayson-motel', 'L1027', 'landmark'],
  ['mbc-drive-shaft--draper-island-station', 'L3149', 'landmark'],
  ['mbc-lights-camera-affirmative-action--pegassi-penthouse', 'L130', 'area'],
  // Randy's Wish List
  ['rwl-grotti-carbonizzare--tequesta-condo-alley', 'L228', 'landmark'],
  ['rwl-gallivanter-baller-st-d--capri-country-club', 'L3600', 'landmark'],
  ['rwl-pegassi-toros--downtown', 'L190', 'area'],
  ['rwl-pegassi-toros--pegassi-residences', 'L130', 'area'],
  ['rwl-pegassi-toros--paradise-wines', 'L4783', 'landmark'],
  ['rwl-granforma-zorrusso--ocean-view-poolside-bar', 'L36', 'area'],
  ['rwl-pfister-neon--ocean-view-poolside-bar', 'L36', 'area'],
  // Style Magazines
  ['sty-hipster-mustache--eternity-apartments-terrace', 'L242', 'landmark'],
  ['sty-blonde-brown-side-part-curtains--the-emerald-hotel-roof-pool', 'L4993', 'landmark'],
  ['sty-ear-web-buzz-cut--house-west-of-righto-cash-carry', 'L1574', 'area'],
  ['sty-orange-purple-neon-cat-eye--luxx-artemis-heights-penthouse', 'L118', 'landmark'],
  // Wyman's Classic Cars
  ['wcc-reynolds-kit-car--willies-service-center', 'L1268', 'area'],

  // Second pass (#60 revised method): guides name a street, a road or a
  // nearby place; the marker sits on a GTADB landmark on that street, as
  // `area` because the house itself is unnamed.
  ['wcc-vapid-riata--shoeless-keys-gas-station', 'L5270', 'area'], // Old Fort Rd, north of the Grassrivers Visitor Center (L625)
  ['wcc-sirius-transgressor--south-port-gellhorn', 'L91', 'area'], // southern tip of town; VGC: behind Eager Beaver Express
  ['wcc-sirius-transgressor--gellhorn-ave-garage', 'L967', 'area'], // Gellhorn Ave, north of Wasteland Off-Road
  ['ud-burg-facility-3--site', 'L3434', 'area'], // off the west coast at Wild Hog Point
  ['bs-killer-prom--key-lento', 'L875', 'area'], // Dolphin Dr, Key Lento
  ['lw-novak-laurent-alcazar-steel-salmon--party-house-dolphin-dr', 'L875', 'area'],
  ['sty-red-braided-cornrows-top-knot--octagonal-waterfront-building-dolphin-drive', 'L875', 'area'],
  ['bs-outback-gas-junkie--waning-sands', 'L4156', 'area'], // Mamey Cir
  ['lw-bg-ark-royal-ashore-rose-gold-black--house-mamey-cir', 'L4156', 'area'],
  ['sty-cowboy-horseshoe-mustache--waterfront-house-on-kingston-road', 'L4540', 'area'],
  ['bs-the-wizards-ruin-loud-clap-of-the-night--watson-bay', 'L724', 'area'], // Longship Dr
  ['bs-goodnight-dollface-goodnight--vespucci-island', 'L1213', 'area'], // Neptune Cir, middle of the island
  ['lw-bg-ark-royal-ashore-chrono-rose-gold-blue--villa-neptune-cir-south', 'L4717', 'area'],
  ['lw-crowex-ambassador-gold-diamond--villa-neptune-cir-north', 'L137', 'area'],
  ['lw-crowex-octane-kaleidoscope--mansion-rialto-cswy', 'L4698', 'area'], // Rialto Cswy, north Casanova Island
  ['rwl-bravado-gauntlet-hellfire--hamlet-m7-junkyard', 'L1582', 'area'], // Galerina St
  ['rwl-bravado-banshee--sweetbay-inn', 'L4380', 'area'], // East Buckley Dr
  ['rwl-pfister-growler--fig-st-garage', 'L4827', 'area'], // Fig St
  ['sty-rainbow-leopard-buzz-cut--waterfront-park-on-delphino-cir', 'L182', 'area'],
  ['sty-80s-pop-shimmer--long-green-warehouse-on-nw-17th-street', 'L5974', 'area'],
  ['sty-floral-bun-wavy-framing--studio-behind-the-horse-mural-on-ne-6th-avenue', 'L5161', 'area'],
  ['sty-gothic-garnet--building-opposite-the-police-station-palmetto-avenue', 'L3252', 'landmark'], // Hamlet Police Department
];

// Positions we derived ourselves (#60 revised method): no GTADB landmark is
// close enough, so the point was read off the GTADB base map (tools/map-crop.py)
// where two or more guides' directions agree on a feature we can identify there.
// Always `area`. [location ids, x, y, what the guides say, guide source ids]
const KL = (set, n) => n.map((p) => `kt-${set}-${p}--dive-site`);
export const DERIVED = [
  [[...KL('cinco-torres', ['ancient-ceremonial-mask', 'ceremonial-plate', 'golden-glove', 'jade-eye-cup', 'rusty-doubloon', 'sacred-necklace']), 'ud-urca-de-cinco-torres--site'],
    -2600, -6750, 'Just east of the small hooked island off south-east Key Lento', 'keengamer-kenton gfinity'],
  [[...KL('lujuriosa', ['ceremonial-bowl', 'ceremonial-knife', 'golden-llama', 'golden-statuette', 'jade-lobe-tankard', 'shiny-doubloon']), 'ud-nuestra-senora-lujuriosa--site'],
    -2900, -6920, 'Between the hooked island and the long island south of it, off south-east Key Lento', 'keengamer-kenton gfinity'],
  [KL('belpoint', ['ancient-bracelet', 'ancient-ingot', 'avian-plate', 'golden-fish', 'lovers-grail']),
    -8000, -1000, 'Open water off the southern tip of Belpoint, west of Bobcat Bight', 'keengamer-kenton'],
  [['ud-bobcat-key-carcass--site'], -5950, -2700, 'South of the Bobcat Key airstrip, north-west of Watson Bay', 'gfinity'],
];

export const DERIVED_SOURCE = {
  id: 'atlasvi-derived', publisher: 'atlasVI', title: 'Positions derived from guide directions on the GTADB base map',
  url: 'https://github.com/levitatedd/gta6-collectible-checklist/blob/staging/docs/map-coverage.md',
  retrieved: null, license: 'Our own work (no third-party coordinates)',
  note: 'Approximate positions we read off the GTADB base map where guides agree on directions to a recognisable feature. Method and uncertainty per location: docs/map-coverage.md.',
};

// GTADB names some places by type only ("Tiki Bar", "Farmacia"); keep their
// wording but drop the trailing region for a shorter label.
const label = (name) => name.split(',').map((s) => s.trim()).filter((s, i, a) => !(i === a.length - 1 && a.length > 2 && /^(Vice City|Vice Beach|Leonida)$/.test(s))).join(', ');

export function applyMatches({ index, collections }, landmarks, today) {
  const spawnIndex = new Map();
  for (const { id } of index.collections) for (const item of collections[id].items) for (const s of item.spawns) spawnIndex.set(s.id, { id, s });
  const changed = new Set();
  const derived = new Set();
  for (const [spawnId, ref, precision] of MATCHES) {
    const hit = spawnIndex.get(spawnId);
    if (!hit) throw new Error(`Unknown location ${spawnId}`);
    const lm = landmarks[ref];
    if (!lm || !Array.isArray(lm[1])) throw new Error(`GTADB ${ref} has no position`);
    if (hit.s.coords) continue;
    hit.s.coords = { system: 'leonida-m', x: Math.round(lm[1][0] * 10) / 10, y: Math.round(lm[1][1] * 10) / 10,
      precision, landmark: label(lm[0]), source: 'gtadb-landmarks', sourceRef: ref };
    changed.add(hit.id);
  }
  for (const [ids, x, y, text, guides] of DERIVED) {
    for (const spawnId of ids) {
      const hit = spawnIndex.get(spawnId);
      if (!hit) throw new Error(`Unknown location ${spawnId}`);
      if (hit.s.coords) continue;
      hit.s.coords = { system: 'leonida-m', x, y, precision: 'area', landmark: text, source: 'atlasvi-derived', sourceRef: guides };
      const c = collections[hit.id];
      if (!c.sources.some((x) => x.id === 'atlasvi-derived')) c.sources.push({ ...DERIVED_SOURCE, retrieved: today });
      derived.add(hit.id);
    }
  }
  for (const id of derived) if (!changed.has(id)) { collections[id].revision += 1; collections[id].updated = today; }
  for (const id of changed) {
    const c = collections[id];
    let src = c.sources.find((x) => x.id === 'gtadb-landmarks');
    if (!src) c.sources.push(src = { ...GTADB_SOURCE });
    if (!src.note.includes(GTADB_COMMIT.slice(0, 12))) src.note += ` ${ADDED_NOTE}`;
    src.retrieved = today;
    c.revision += 1;
    c.updated = today;
  }
  return new Set([...changed, ...derived]);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const path = process.argv[2];
  if (!path) { console.error('usage: node tools/gtadb-landmark-matches.mjs <landmarks.json>'); process.exit(1); }
  const landmarks = JSON.parse(readFileSync(path, 'utf8'));
  const files = loadCatalogFiles();
  const changed = applyMatches(files, landmarks, new Date().toISOString().slice(0, 10));
  for (const id of changed) {
    const entry = files.index.collections.find((e) => e.id === id);
    writeFileSync(new URL(`../src/data/${entry.file}`, import.meta.url), `${JSON.stringify(files.collections[id], null, 1)}\n`);
  }
  console.log(`Updated ${[...changed].join(', ') || 'nothing'}`);
}
