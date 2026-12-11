// Map coordinate coverage and provenance across every collection (#60).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';
import { coverage } from '../../tools/map-coverage.mjs';
import { MATCHES, DERIVED, GTADB_SOURCE } from '../../tools/gtadb-landmark-matches.mjs';
import { SCREENSHOT } from '../../tools/screenshot-matches.mjs';

const files = loadCatalogFiles();
const { index, collections } = files;
const allSourceIds = new Set(Object.values(collections).flatMap((c) => c.sources.map((x) => x.id)));
const spawns = Object.values(collections).flatMap((c) => c.items.flatMap((it) => it.spawns.map((s) => ({ c, it, s }))));

test('every position names a licensed source the collection lists, and none claims an in-game check', () => {
  for (const { c, s } of spawns) {
    if (!s.coords) continue;
    const src = c.sources.find((x) => x.id === s.coords.source);
    assert.ok(src, `${s.id}: coords source listed`);
    assert.ok(src.license, `${s.id}: position source has a stated licence`);
    assert.notEqual(s.coords.precision, 'exact', `${s.id}: no published position is marked exact`);
    assert.equal(s.verifiedInGame, false, s.id);
    assert.ok(s.coords.landmark, s.id);
    if (s.coords.source === 'gtadb-landmarks') assert.match(s.coords.sourceRef, /^L\d+$/, s.id);
    else {
      assert.equal(s.coords.source, 'atlasvi-derived', s.id);
      assert.equal(s.coords.precision, 'area', `${s.id}: derived positions are always approximate`);
      for (const g of s.coords.sourceRef.split(' ')) assert.ok(allSourceIds.has(g), `${s.id}: guide ${g} is a catalog source`);
    }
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
  for (const { s } of spawns) if (s.coords?.source === 'gtadb-landmarks') {
    const prev = at.get(s.coords.sourceRef);
    if (prev) assert.ok(Math.hypot(prev.x - s.coords.x, prev.y - s.coords.y) < 1, `${s.id} vs ${s.coords.sourceRef}`);
    else at.set(s.coords.sourceRef, s.coords);
  }
});

test('derived positions are applied as reviewed', () => {
  const byId = new Map(spawns.map((x) => [x.s.id, x.s]));
  for (const [ids, x, y] of DERIVED) for (const id of ids) {
    const s = byId.get(id);
    assert.ok(s, `${id} exists`);
    assert.deepEqual([s.coords.x, s.coords.y, s.coords.source], [x, y, 'atlasvi-derived'], id);
  }
});

test('screenshot-matched positions are applied as reviewed, citing the guide the collection lists', () => {
  const byId = new Map(spawns.map((x) => [x.s.id, x]));
  const seen = new Set();
  for (const [ids, x, y, label, guides] of SCREENSHOT) for (const id of ids) {
    const hit = byId.get(id);
    assert.ok(hit, `${id} exists`);
    assert.ok(!seen.has(id), `${id} listed once`);
    seen.add(id);
    const { c, s } = hit;
    assert.deepEqual([s.coords.x, s.coords.y, s.coords.source, s.coords.precision, s.coords.landmark], [x, y, 'atlasvi-derived', 'area', label], id);
    assert.ok(guides.split(' ').includes(s.coords.sourceRef), id);
    assert.ok(c.sources.some((src) => src.id === s.coords.sourceRef), `${id}: guide listed by ${c.id}`);
  }
});

test('coverage never drops below the #60 audit', () => {
  const floor = { 'randys-wish-list': 37, 'wymans-classic-cars': 15, 'kentons-treasures': 41, 'underwater-discoveries': 33,
    'luxury-watches': 21, 'magazines-books-comics': 47, 'book-swaps': 7, 'style-magazines': 27, 'unique-playlists': 2 };
  const rows = coverage(files);
  assert.deepEqual(rows.map((r) => r.id), index.collections.map((e) => e.id));
  for (const r of rows) assert.ok(r.mapped >= (floor[r.id] ?? 0), `${r.id}: ${r.mapped} mapped`);
  assert.ok(rows.reduce((t, r) => t + r.spawns, 0) >= 316);
});
