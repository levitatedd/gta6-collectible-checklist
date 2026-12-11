// Map coordinate coverage and provenance across every collection (#60).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';
import { coverage } from '../../tools/map-coverage.mjs';
import { MATCHES, GTADB_SOURCE } from '../../tools/gtadb-landmark-matches.mjs';

const files = loadCatalogFiles();
const { index, collections } = files;
const spawns = Object.values(collections).flatMap((c) => c.items.flatMap((it) => it.spawns.map((s) => ({ c, it, s }))));

test('every position names a licensed source the collection lists, and none claims an in-game check', () => {
  for (const { c, s } of spawns) {
    if (!s.coords) continue;
    const src = c.sources.find((x) => x.id === s.coords.source);
    assert.ok(src, `${s.id}: coords source listed`);
    assert.ok(src.license, `${s.id}: position source has a stated licence`);
    assert.notEqual(s.coords.precision, 'exact', `${s.id}: no published position is marked exact`);
    assert.equal(s.verifiedInGame, false, s.id);
    assert.match(s.coords.sourceRef, /^L\d+$/, s.id);
    assert.ok(s.coords.landmark, s.id);
  }
});

test('GTADB is cited the same way in every collection', () => {
  for (const c of Object.values(collections)) {
    const src = c.sources.find((x) => x.id === 'gtadb-landmarks');
    if (!src) continue;
    assert.equal(src.url, GTADB_SOURCE.url, c.id);
    assert.equal(src.license, 'CC BY 4.0', c.id);
  }
});

test('reviewed GTADB matches are applied as reviewed', () => {
  const byId = new Map(spawns.map((x) => [x.s.id, x.s]));
  for (const [id, ref, precision] of MATCHES) {
    const s = byId.get(id);
    assert.ok(s, `${id} exists`);
    assert.equal(s.coords?.sourceRef, ref, id);
    assert.equal(s.coords.precision, precision, id);
  }
});

test('locations at the same GTADB landmark share one position', () => {
  const at = new Map();
  for (const { s } of spawns) if (s.coords) {
    const prev = at.get(s.coords.sourceRef);
    if (prev) assert.ok(Math.hypot(prev.x - s.coords.x, prev.y - s.coords.y) < 1, `${s.id} vs ${s.coords.sourceRef}`);
    else at.set(s.coords.sourceRef, s.coords);
  }
});

test('underwater sites stay unmapped until a licensed source with positions exists', () => {
  for (const id of ['kentons-treasures', 'underwater-discoveries']) {
    for (const it of collections[id].items) for (const s of it.spawns) assert.equal(s.coords, null, s.id);
  }
});

test('coverage never drops below the #60 audit', () => {
  const floor = { 'randys-wish-list': 27, 'wymans-classic-cars': 7, 'luxury-watches': 5, 'magazines-books-comics': 32,
    'book-swaps': 1, 'style-magazines': 11, 'unique-playlists': 2 };
  const rows = coverage(files);
  assert.deepEqual(rows.map((r) => r.id), index.collections.map((e) => e.id));
  for (const r of rows) assert.ok(r.mapped >= (floor[r.id] ?? 0), `${r.id}: ${r.mapped} mapped`);
  assert.ok(rows.reduce((t, r) => t + r.spawns, 0) >= 316);
});
