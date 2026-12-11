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
];

// GTADB names some places by type only ("Tiki Bar", "Farmacia"); keep their
// wording but drop the trailing region for a shorter label.
const label = (name) => name.split(',').map((s) => s.trim()).filter((s, i, a) => !(i === a.length - 1 && a.length > 2 && /^(Vice City|Vice Beach|Leonida)$/.test(s))).join(', ');

export function applyMatches({ index, collections }, landmarks, today) {
  const spawnIndex = new Map();
  for (const { id } of index.collections) for (const item of collections[id].items) for (const s of item.spawns) spawnIndex.set(s.id, { id, s });
  const changed = new Set();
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
  for (const id of changed) {
    const c = collections[id];
    let src = c.sources.find((x) => x.id === 'gtadb-landmarks');
    if (!src) c.sources.push(src = { ...GTADB_SOURCE });
    if (!src.note.includes(GTADB_COMMIT.slice(0, 12))) src.note += ` ${ADDED_NOTE}`;
    src.retrieved = today;
    c.revision += 1;
    c.updated = today;
  }
  return changed;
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
