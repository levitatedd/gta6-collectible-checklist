// The shared collection contract (docs/collections.md), checked against a
// test-only fixture that uses every optional field.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateCatalog, validateCollection, checkIdRegistry, publishedIds } from '../../src/js/catalog/validate.js';
import { indexCatalog } from '../../src/js/catalog/load.js';
import { progressKeys, stagesOf, stageKey, mapActionLabel, precisionNote, locationNoun, isExactPosition } from '../../src/js/catalog/types.js';
import { createProgress } from '../../src/js/progress.js';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const fixture = () => JSON.parse(readFileSync(new URL('../fixtures/contract-collection.json', import.meta.url), 'utf8'));
const placesFile = () => JSON.parse(readFileSync(new URL('../fixtures/contract-places.json', import.meta.url), 'utf8'));
const { collections } = loadCatalogFiles();
const randy = () => JSON.parse(JSON.stringify(collections['randys-wish-list']));

function catalogWith(fx = fixture(), { goals, places = placesFile() } = {}) {
  const index = { schema: 1, collections: [{ id: 'randys-wish-list', file: 'r' }, { id: fx.id, file: 'f' }], places: 'p', goals };
  return { index, cols: { 'randys-wish-list': randy(), [fx.id]: fx }, places };
}

test('the fixture uses every optional field and passes validation', () => {
  const { index, cols, places } = catalogWith(undefined, { goals: [{ id: 'g', title: 'G', members: ['test-contracts', 'rwl-bravado-banshee'], required: 2, status: 'reported', sources: ['test-contracts/fixture'] }] });
  assert.deepEqual(validateCatalog(index, cols, places), []);
});

test('optional fields are validated when present', () => {
  const bad = (mutate, expect) => {
    const c = fixture();
    mutate(c);
    const errors = validateCollection(c);
    assert.ok(errors.some((e) => e.includes(expect)), `${expect}\n${errors.join('\n')}`);
  };
  bad((c) => { c.icon = 'rocket'; }, '.icon');
  bad((c) => { c.mapAction = 'Show this wonderful collectible on the map'; }, '.mapAction');
  bad((c) => { c.stages.push({ id: 'fee-paid', label: 'Again' }); }, 'duplicate stage');
  bad((c) => { c.items[2].stages = ['nope']; }, 'stages must list');
  bad((c) => { c.items[0].acquisition.method = 'teleport'; }, 'method must be one of');
  bad((c) => { delete c.items[0].acquisition.sources; }, 'acquisition.sources');
  bad((c) => { c.items[0].availability.untilChapter = 1; }, 'untilChapter is before fromChapter');
  bad((c) => { c.items[0].availability.missable = 'maybe'; }, 'missable must be one of');
  bad((c) => { delete c.availability.sources; }, '.availability.sources');
  bad((c) => { c.items[0].spawns[1].availability.fromChapter = 0; }, 'fromChapter must be a positive integer');
  bad((c) => { c.items[0].character = 'trevor'; }, 'character must be one of');
  bad((c) => { c.items[0].spawns[0].kind = 'primary'; }, 'must have kind "required"');
  bad((c) => { c.items[0].locationRule = 'some'; }, 'locationRule must be any or all');
  bad((c) => { c.items[0].spawns[0].tags = ['lava']; }, 'tags must come from');
});

test('cross-collection references, goals and places are checked catalog-wide', () => {
  const fx = fixture();
  fx.items[1].related = ['nope'];
  fx.items[1].spawns[0].sameAs = 'rwl-bravado-banshee--nowhere';
  const places = placesFile();
  places.places[0].collections = ['unknown'];
  const { index, cols } = catalogWith(fx, { places, goals: [{ id: 'g', title: 'G', members: ['nope'], required: 0, status: 'maybe', sources: ['fixture'] }] });
  const errors = validateCatalog(index, cols, places).join('\n');
  for (const expect of ['related "nope"', 'sameAs', 'members must be', 'required must be', 'status must be', 'sources must be "<collection id>/<source id>"', 'collections must list known']) {
    assert.ok(errors.includes(expect), `${expect}\n${errors}`);
  }
});

test('a goal can count whole groups (sets) instead of items', () => {
  const goal = { id: 'sets', title: 'Sets', unit: 'groups', members: ['test-contracts/set-a'], required: 1, status: 'reported', sources: ['test-contracts/fixture'] };
  const { index, cols, places } = catalogWith(undefined, { goals: [goal] });
  assert.deepEqual(validateCatalog(index, cols, places), []);
  const cat = indexCatalog(index, cols, places);
  assert.equal(cat.goals[0].groups.length, 1);
  assert.equal(cat.goals[0].groups[0].label, 'Set A');
  assert.equal(cat.goals[0].groups[0].items.length, 3);
  const bad = catalogWith(undefined, { goals: [{ ...goal, members: ['tc-reward'] }] });
  assert.ok(validateCatalog(bad.index, bad.cols, bad.places).some((e) => e.includes('groups goal')));
  const badUnit = catalogWith(undefined, { goals: [{ ...goal, unit: 'sets' }] });
  assert.ok(validateCatalog(badUnit.index, badUnit.cols, badUnit.places).some((e) => e.includes('unit must be')));
});

test('a source ID means the same URL in every collection', () => {
  const fx = fixture();
  fx.sources.push({ id: 'vgc', publisher: 'VGC', title: 'Another page', url: 'https://www.videogameschronicle.com/other/', retrieved: '2026-12-10' });
  const { index, cols, places } = catalogWith(fx);
  assert.ok(validateCatalog(index, cols, places).some((e) => e.includes('source "vgc" has a different URL')));
  fx.sources[1].url = randy().sources.find((s) => s.id === 'vgc').url;
  assert.deepEqual(validateCatalog(index, { ...cols, [fx.id]: fx }, places), [], 'same ID and URL is fine');
});

test('a location may point at the same spot in another collection', () => {
  const fx = fixture();
  fx.items[1].spawns[0].sameAs = 'rwl-bravado-banshee--sunrise-premium-autos';
  const { index, cols, places } = catalogWith(fx);
  assert.deepEqual(validateCatalog(index, cols, places), []);
});

test('stage IDs are published and must be registered like any other ID', () => {
  const ids = publishedIds(fixture());
  assert.ok(ids.includes('test-contracts::fee-paid'));
  const { missing } = checkIdRegistry({ ids: [...ids, 'test-contracts::removed-stage'] }, { 'test-contracts': fixture() });
  assert.deepEqual(missing, ['test-contracts::removed-stage']);
});

test('indexing resolves goals, places and stage helpers', () => {
  const { index, cols, places } = catalogWith(undefined, { goals: [{ id: 'g', title: 'G', members: ['test-contracts/set-a', 'tc-reward', 'rwl-bravado-banshee'], required: null, status: 'unknown', sources: ['test-contracts/fixture'] }] });
  const cat = indexCatalog(index, cols, places);
  assert.equal(cat.goals[0].items.length, 4, 'members are deduplicated');
  assert.equal(cat.places[0].sourceList[0].publisher, 'Fixture');
  const c = cat.byId.get('test-contracts');
  assert.deepEqual(stagesOf(cat.items.get('tc-reward')).map((s) => s.id), ['collected']);
  assert.deepEqual(locationNoun(cat.byId.get('randys-wish-list')), { one: 'spot', many: 'spots' });
  assert.deepEqual(progressKeys(c), [
    'tc-all-scans', stageKey('tc-all-scans', 'fee-paid'), stageKey('tc-all-scans', 'collected'), 'tc-all-scans--reef', 'tc-all-scans--pier',
    'tc-no-marker', 'tc-no-marker::fee-paid', 'tc-no-marker::collected',
    'tc-reward', 'tc-reward::collected',
  ]);
  assert.equal(precisionNote(cat.spawns.get('rwl-bravado-banshee--sunrise-premium-autos')), 'Approximate: marked at a nearby landmark');
  assert.equal(precisionNote(cat.spawns.get('tc-all-scans--pier')), 'No map position yet');
});

// #65: one wording for every collection, from coords.precision alone.
test('map button wording comes only from coordinate precision', () => {
  const at = (precision, extra = {}) => ({ coords: { system: 'leonida-m', x: 0, y: 0, precision }, ...extra });
  assert.equal(mapActionLabel(at('exact')), 'Show Location On Map');
  assert.equal(mapActionLabel(at('landmark')), 'Show Approx. Location On Map');
  assert.equal(mapActionLabel(at('area')), 'Show Approx. Location On Map');
  assert.equal(mapActionLabel(at(undefined)), 'Show Approx. Location On Map', 'unknown precision is treated as approximate');
  assert.equal(mapActionLabel(at('bogus')), 'Show Approx. Location On Map');
  assert.equal(mapActionLabel({ coords: null }), null, 'no position, no button');
  // Not driven by in-game verification or by the collection's old mapAction.
  assert.equal(mapActionLabel(at('landmark', { verifiedInGame: true })), 'Show Approx. Location On Map');
  assert.equal(mapActionLabel(at('exact', { verifiedInGame: false, item: { collection: { mapAction: 'Show car', itemNoun: { one: 'car' } } } })), 'Show Location On Map');
  assert.equal(isExactPosition({ precision: 'exact' }), true);
  assert.equal(isExactPosition(null), false);
  const { index, cols, places } = catalogWith();
  const cat = indexCatalog(index, cols, places);
  const labels = new Set([...cat.spawns.values()].map(mapActionLabel));
  for (const l of labels) assert.ok([null, 'Show Location On Map', 'Show Approx. Location On Map'].includes(l), String(l));
  for (const s of cat.spawns.values()) if (s.coords) assert.equal(mapActionLabel(s) === 'Show Location On Map', s.coords.precision === 'exact', s.id);
});

const memoryStorage = (initial) => {
  const store = new Map(initial ? [['progress', initial]] : []);
  return { readJSON: (k) => store.get(k) ?? null, writeJSON: (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); return true; }, store };
};

test('every collection shares one progress record; sub-steps never count as completion', () => {
  const storage = memoryStorage();
  const p = createProgress({ storage });
  p.set('tc-all-scans--reef', true);
  p.set(stageKey('tc-all-scans', 'fee-paid'), true);
  p.set('rwl-bravado-banshee', true);
  assert.equal(p.count([{ id: 'tc-all-scans' }, { id: 'rwl-bravado-banshee' }]), 1);
  assert.deepEqual(Object.keys(storage.store.get('progress').items).sort(), ['rwl-bravado-banshee', 'tc-all-scans--reef', 'tc-all-scans::fee-paid']);
});

test('exportRecord returns a copy of the full record; replaceAll swaps it in one change', () => {
  const storage = memoryStorage({ schema: 1, items: { a: { done: true, at: '2026-01-01T00:00:00.000Z' }, 'orphan-from-newer-catalog': { done: true, at: '2026-01-01T00:00:00.000Z' } }, updatedAt: null });
  const p = createProgress({ storage, replacements: new Map([['old', 'new']]) });
  const exported = p.exportRecord();
  assert.deepEqual(Object.keys(exported.items).sort(), ['a', 'orphan-from-newer-catalog']);
  exported.items.a.done = false;
  assert.equal(p.isDone('a'), true, 'export is a copy');

  const events = [];
  p.subscribe((ids) => events.push(ids));
  assert.equal(p.replaceAll({ schema: 1, items: { b: { done: true, at: 'x' }, old: { done: true, at: 'y' } }, updatedAt: null }), true);
  assert.deepEqual(events, [null], 'one change event');
  assert.equal(p.isDone('a'), false);
  assert.equal(p.isDone('b'), true);
  assert.equal(p.isDone('new'), true, 'retired IDs are migrated on import');
  assert.deepEqual(Object.keys(storage.store.get('progress').items).sort(), ['b', 'new']);

  assert.equal(p.replaceAll('not a record'), false);
  assert.equal(p.replaceAll(null), false);
  assert.equal(p.replaceAll({ schema: 99, items: {} }), false, 'a newer schema is not imported blindly');
  assert.equal(p.isDone('b'), true, 'refused imports change nothing');
});
