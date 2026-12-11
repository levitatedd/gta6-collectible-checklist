import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCatalog, validateCollection, checkIdRegistry } from '../../src/js/catalog/validate.js';
import { indexCatalog } from '../../src/js/catalog/load.js';
import { loadCatalogFiles, loadIdRegistry } from '../../tools/catalog-files.mjs';

const { index, collections, places } = loadCatalogFiles();
const clone = (x) => JSON.parse(JSON.stringify(x));
const randy = () => clone(collections['randys-wish-list']);

test('the shipped catalog passes validation', () => {
  assert.deepEqual(validateCatalog(index, collections, places), []);
});

test('every published ID is still present or retired, and every ID is registered', () => {
  const registry = loadIdRegistry();
  const { missing, unregistered } = checkIdRegistry(registry, collections, places);
  assert.deepEqual(missing, [], 'IDs were removed; retire them instead (docs/catalog.md)');
  assert.deepEqual(unregistered, [], 'run node tools/register-ids.mjs');
});

test("Randy's Wish List: 22 cars, each counted once however many spawns it has", () => {
  const c = collections['randys-wish-list'];
  assert.equal(c.items.length, 22);
  assert.equal(c.total.count, 22);
  assert.equal(c.total.status, 'reported', 'the total is reported by guides, not confirmed in-game');
  const spawnCount = c.items.reduce((n, it) => n + it.spawns.length, 0);
  assert.ok(spawnCount > c.items.length, 'alternate spawns exist but are not items');
  for (const it of c.items) assert.equal(it.spawns.filter((s) => s.kind === 'primary').length, 1, it.id);
});

test('no spawn claims to be checked in-game yet, and marker positions always say where they came from', () => {
  for (const it of collections['randys-wish-list'].items) {
    for (const s of it.spawns) {
      assert.equal(s.verifiedInGame, false, s.id);
      if (s.coords) {
        assert.ok(['gtadb-landmarks', 'atlasvi-derived'].includes(s.coords.source), s.id);
        assert.ok(['landmark', 'area'].includes(s.coords.precision), s.id);
      }
    }
  }
});

test('validation catches duplicate IDs, unknown sources, bad coordinates and missing fields', () => {
  const c = randy();
  c.items[1].id = c.items[0].id;
  assert.ok(validateCollection(c).some((e) => e.includes('duplicate id')));

  const d = randy();
  d.items[0].sources.push('made-up-guide');
  assert.ok(validateCollection(d).some((e) => e.includes('unknown source "made-up-guide"')));

  const e = randy();
  e.items[0].spawns[0].coords = { system: 'leonida-m', x: 99999, y: 0, precision: 'exact', source: 'vgc' };
  assert.ok(validateCollection(e).some((x) => x.includes('coords.x out of range')));

  const f = randy();
  delete f.items[0].name;
  f.items[0].spawns[0].sources = [];
  const errs = validateCollection(f);
  assert.ok(errs.some((x) => x.includes('name is required')));
  assert.ok(errs.some((x) => x.includes('needs at least 1 source')));

  const g = randy();
  g.items[0].spawns.forEach((s) => { s.kind = 'alternate'; });
  assert.ok(validateCollection(g).some((x) => x.includes('exactly one primary')));

  const h = randy();
  h.total = { count: 5, status: 'unknown' };
  assert.ok(validateCollection(h).some((x) => x.includes('null when the total is unknown')));
});

test('a retired ID cannot still be in use, and its replacement must exist', () => {
  const c = randy();
  c.retired = [{ id: c.items[0].id, replacedBy: null, reason: 'test' }];
  assert.ok(validateCollection(c).some((x) => x.includes('retired but still in use')));
  const d = randy();
  d.retired = [{ id: 'rwl-old-car', replacedBy: 'rwl-nope', reason: 'test' }];
  assert.ok(validateCollection(d).some((x) => x.includes('unknown item rwl-nope')));
});

test('the index links items, spawns, sources and replacements', () => {
  const c = randy();
  c.retired = [{ id: 'rwl-old-name', replacedBy: c.items[0].id, reason: 'renamed' }];
  const cat = indexCatalog(index, { ...JSON.parse(JSON.stringify(collections)), 'randys-wish-list': c });
  const item = cat.items.get(c.items[0].id);
  assert.equal(item.collection.id, 'randys-wish-list');
  assert.equal(cat.spawns.get(item.spawns[0].id).item, item);
  assert.equal(cat.replacements.get('rwl-old-name'), item.id);
  assert.ok(item.collection.sourceById.get('vgc').url.startsWith('https://'));
});
