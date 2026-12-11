// Data checks for Wyman's Classic Cars (#24). Research and provenance:
// docs/collections/wymans-classic-cars.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';
import { progressKeys } from '../../src/js/catalog/types.js';
import { indexCatalog } from '../../src/js/catalog/load.js';

const { index, collections, places } = loadCatalogFiles();
const c = collections['wymans-classic-cars'];
const byId = (id) => c.items.find((it) => it.id === `wcc-${id}`);

test('five cars, counted once each; the total is reported, not confirmed', () => {
  assert.equal(c.items.length, 5);
  assert.equal(c.total.count, 5);
  assert.equal(c.total.status, 'reported');
});

test('wreck counts match every guide: 3, 3, 4, 5 and none for the Deviant (15 in all)', () => {
  const counts = Object.fromEntries(c.items.map((it) => [it.id, it.spawns.length]));
  assert.deepEqual(counts, {
    'wcc-sirius-transgressor': 3, 'wcc-vapid-riata': 3, 'wcc-declasse-mamba-gt': 4, 'wcc-reynolds-kit-car': 5, 'wcc-schyster-deviant': 0,
  });
  for (const it of c.items.filter((x) => x.spawns.length)) {
    assert.equal(it.locationRule, 'all', `${it.id}: every wreck is a required scan`);
    assert.ok(it.spawns.every((s) => s.kind === 'required'), it.id);
  }
});

test('wreck scans, fee and pick-up are sub-steps and never count as cars', () => {
  assert.deepEqual(c.stages.map((s) => s.id), ['fee-paid', 'collected']);
  const cat = indexCatalog(index, collections, places);
  const keys = progressKeys(cat.byId.get(c.id));
  assert.equal(keys.length, 5 + 15 + 5 * 2, 'items + wreck ticks + two stages per car');
  assert.equal(keys.filter((k) => c.items.some((it) => it.id === k)).length, 5);
});

test('the collection is marked Ultimate Edition only, with an official source', () => {
  assert.deepEqual(c.availability.editions, ['Ultimate Edition']);
  assert.ok(c.availability.sources.includes('rockstar-editions'));
  assert.equal(c.availability.fromChapter, 2);
  assert.equal(c.availability.missable, 'unknown', 'guides do not settle missability');
});

test('the Wild Hog Point wreck needs the Cut-Off Tool from Chapter 3', () => {
  const s = byId('reynolds-kit-car').spawns.find((x) => x.id.endsWith('--wild-hog-point-container'));
  assert.equal(s.availability.fromChapter, 3);
  assert.ok(s.availability.requires.some((r) => r.includes('Cut-Off Tool')));
});

test('every car, wreck and claim is cited, and nothing claims in-game verification', () => {
  for (const it of c.items) {
    assert.ok(it.sources.length >= 6, `${it.id} is listed by several guides`);
    assert.ok(it.acquisition.sources.length >= 1, it.id);
    for (const s of it.spawns) {
      assert.equal(s.verifiedInGame, false, s.id);
      assert.ok(s.sources.length >= 6, `${s.id} is reported by several guides`);
    }
  }
});

test('markers sit on cited GTADB landmarks or our own screenshot matches (#60); every wreck has a position', () => {
  const mapped = c.items.flatMap((it) => it.spawns).filter((s) => s.coords);
  const gtadb = mapped.filter((s) => s.coords.source === 'gtadb-landmarks');
  assert.deepEqual(gtadb.map((s) => s.coords.sourceRef).sort(), ['L1268', 'L3434', 'L3956', 'L406', 'L4811', 'L512', 'L5270', 'L776', 'L91', 'L967']);
  for (const s of mapped) {
    if (s.coords.source !== 'gtadb-landmarks') assert.deepEqual([s.coords.source, s.coords.sourceRef, s.coords.precision], ['atlasvi-derived', 'powerpyx-wyman', 'area'], s.id);
    assert.ok(['landmark', 'area'].includes(s.coords.precision), s.id);
    assert.ok(s.coords.landmark, s.id);
  }
  assert.equal(c.items.flatMap((it) => it.spawns).filter((s) => !s.coords).length, 0);
});
test("Wyman's scrapyard is a place, not a collectible", () => {
  const p = places.places.find((x) => x.id === 'wymans-world-auto-salvage');
  assert.equal(p.kind, 'service');
  assert.deepEqual(p.collections, ['wymans-classic-cars']);
  assert.equal(p.coords.source, 'gtadb-landmarks');
});
