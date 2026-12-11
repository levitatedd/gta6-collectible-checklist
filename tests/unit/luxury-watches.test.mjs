// Luxury Watches (#25): the research claims the collection relies on.
// See docs/collections/luxury-watches.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCollection } from '../../src/js/catalog/validate.js';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const { index, collections } = loadCatalogFiles();
const c = collections['luxury-watches'];
const spawns = c.items.flatMap((it) => it.spawns);

test('the collection is listed in the catalog and validates', () => {
  assert.ok(index.collections.some((e) => e.id === 'luxury-watches'));
  assert.deepEqual(validateCollection(JSON.parse(JSON.stringify(c))), []);
});

test('34 watches, a reported (not confirmed) total', () => {
  assert.equal(c.items.length, 34);
  assert.equal(c.total.count, 34);
  assert.equal(c.total.status, 'reported');
  assert.ok(spawns.every((s) => s.verifiedInGame === false), 'nothing is checked in-game yet');
});

test('every watch has a brand, an acquisition method and at least two guides', () => {
  for (const it of c.items) {
    assert.ok(['Crowex', 'B&G', 'Novak Laurent'].includes(it.manufacturer), it.id);
    assert.ok(it.acquisition?.text, it.id);
    assert.ok(it.sources.length >= 2, `${it.id} cites ${it.sources.length}`);
    assert.ok(it.id.startsWith('lw-'), it.id);
  }
});

test('names are unique so same-model watches can be told apart', () => {
  const names = c.items.map((it) => `${it.manufacturer} ${it.name}`);
  assert.equal(new Set(names).size, names.length);
});

test('acquisition methods and groups match the research', () => {
  const count = (m) => c.items.filter((it) => it.acquisition.method === m).length;
  assert.equal(count('operation'), 8, 'eight Key Valuables in Illegal Operations');
  assert.equal(count('safe'), 5);
  assert.equal(count('encounter'), 2);
  for (const it of c.items.filter((x) => x.acquisition.method === 'operation')) assert.equal(it.group, 'operations', it.id);
});

test('characters: Jason or Lucia, null only where guides disagree', () => {
  for (const it of c.items) {
    if (it.character === null) assert.ok(it.conflicts?.some((t) => /wears|who wears/.test(t)), `${it.id} has no owner and no conflict`);
    else assert.ok(['jason', 'lucia'].includes(it.character), it.id);
  }
});

test('the missable stranger encounter is flagged permanent; nothing defaults to "no" without a source', () => {
  const gene = c.items.find((it) => it.id === 'lw-novak-laurent-haute-grandeur-platinum-red');
  assert.equal(gene.availability.missable, 'permanent');
  for (const it of c.items) if (it.availability) assert.ok(it.availability.sources.length, it.id);
});

test('markers only at cited GTADB landmarks or our own screenshot matches (#60)', () => {
  const placed = spawns.filter((s) => s.coords);
  assert.deepEqual(placed.filter((s) => s.coords.source === 'gtadb-landmarks').map((s) => s.coords.sourceRef).sort(), ['L118', 'L121', 'L137', 'L1690', 'L3078', 'L4156', 'L4698', 'L4717', 'L6211', 'L875']);
  for (const s of placed) {
    if (s.coords.source !== 'gtadb-landmarks') assert.deepEqual([s.coords.source, s.coords.sourceRef], ['atlasvi-derived', 'powerpyx'], s.id);
    assert.ok(['landmark', 'area'].includes(s.coords.precision), s.id);
  }
});

test('disputed VR gamer house keeps both reported spots without a marker', () => {
  const vr = c.items.find((it) => it.id === 'lw-bg-ark-royal-quantum-vr-gamer');
  assert.deepEqual(vr.spawns.map((s) => s.area), ['Key Lento', 'Ambrosia']);
  assert.ok(vr.spawns.every((s) => s.coords === null));
});
