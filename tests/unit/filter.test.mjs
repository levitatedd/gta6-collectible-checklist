import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterItems, normalize, statusCounts, areasOf } from '../../src/js/filter.js';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';
import { indexCatalog } from '../../src/js/catalog/load.js';

const { index, collections } = loadCatalogFiles();
const cat = indexCatalog(index, collections);
const items = cat.byId.get('randys-wish-list').items;
const none = () => false;
const base = { q: '', status: 'all', group: 'all', area: 'all' };

test('normalize ignores accents, case and punctuation', () => {
  assert.equal(normalize('Übermacht  Cypher!'), 'ubermacht cypher');
});

test('search matches names, makers and places, with every word required', () => {
  const names = (q) => filterItems(items, { ...base, q }, { isDone: none }).map((i) => i.name);
  assert.deepEqual(names('ubermacht'), ['Cypher']);
  assert.ok(names('sunrise premium').includes('Banshee'));
  assert.deepEqual(names('pegassi vitello'), ['Vitello']);
  assert.deepEqual(names('zzzz'), []);
});

test('spoiler names are not searchable until revealed', () => {
  const mamba = (revealed) => filterItems(items, { ...base, q: 'mamba' }, { isDone: none, isRevealed: () => revealed });
  assert.equal(mamba(false).length, 0);
  assert.equal(mamba(true).length, 1);
});

test('status, group and area filters', () => {
  const done = new Set(['rwl-pegassi-vitello']);
  const isDone = (id) => done.has(id);
  assert.equal(filterItems(items, { ...base, status: 'remaining' }, { isDone }).length, items.length - 1);
  assert.deepEqual(filterItems(items, { ...base, status: 'done' }, { isDone }).map((i) => i.id), ['rwl-pegassi-vitello']);
  assert.ok(filterItems(items, { ...base, group: 'final' }, { isDone }).every((i) => i.group === 'final'));
  const southside = filterItems(items, { ...base, area: 'Southside' }, { isDone });
  assert.ok(southside.length > 0 && southside.every((i) => i.spawns.some((s) => s.area === 'Southside')));
  assert.deepEqual(statusCounts(items, isDone), { all: 22, done: 1, remaining: 21 });
});

test('alternate spawns never add items: each car appears once in results', () => {
  const res = filterItems(items, { ...base, q: 'capri' }, { isDone: none });
  assert.equal(new Set(res.map((i) => i.id)).size, res.length);
  const areas = areasOf(items);
  assert.ok(areas.find((a) => a.area === 'Capri').count <= items.length);
});
