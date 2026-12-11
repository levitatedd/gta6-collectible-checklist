import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceVisible, servesContext, selectAll, toggleCollection, DEFAULT_MAP_PREFS } from '../../src/js/map-filters.js';

const places = JSON.parse(readFileSync(new URL('../../src/data/places.json', import.meta.url), 'utf8')).places;
const wyman = places.find((p) => p.id === 'wymans-world-auto-salvage');
const kenton = places.find((p) => p.id === 'kentons-shop');
const shownIds = ['randys-wish-list', 'wymans-classic-cars', 'kentons-treasures', 'underwater-discoveries'];
const on = (collection, ids = shownIds) => places.filter((p) => serviceVisible(p, { services: true, collection, shownIds: ids })).map((p) => p.id);

test('services are on by default', () => {
  assert.equal(DEFAULT_MAP_PREFS.places, true);
});

test('All shows every service whose collection is visible', () => {
  assert.deepEqual(on('all').sort(), ['kentons-shop', 'wymans-world-auto-salvage']);
});

test("each service appears with its own collection", () => {
  assert.deepEqual(on('wymans-classic-cars'), ['wymans-world-auto-salvage']);
  assert.deepEqual(on('kentons-treasures'), ['kentons-shop']);
  assert.deepEqual(on('underwater-discoveries'), ['kentons-shop']);
  assert.deepEqual(on('randys-wish-list'), []);
});

test('turning Services off hides every service marker', () => {
  for (const c of ['all', 'wymans-classic-cars', 'kentons-treasures']) {
    assert.deepEqual(places.filter((p) => serviceVisible(p, { services: false, collection: c, shownIds })), []);
  }
});

test('services for hidden collections never show', () => {
  const ids = shownIds.filter((id) => id !== 'wymans-classic-cars');
  assert.deepEqual(on('all', ids), ['kentons-shop']);
  assert.equal(serviceVisible(wyman, { services: true, collection: 'wymans-classic-cars', shownIds: ids }), false);
  // Kenton's shop stays while either of its collections is visible.
  assert.equal(servesContext(kenton, { collection: 'all', shownIds: ['underwater-discoveries'] }), true);
  assert.equal(servesContext(kenton, { collection: 'all', shownIds: ['randys-wish-list'] }), false);
});

test('All keeps Hide completed and Services as they were', () => {
  const state = { hideDone: true, collections: 'kentons-treasures', places: false };
  assert.deepEqual(selectAll(state), { hideDone: true, collections: 'all', places: false });
});

test('tapping the chosen collection again returns to All, keeping toggles', () => {
  const state = { hideDone: true, collections: 'all', places: true };
  const picked = toggleCollection(state, 'wymans-classic-cars', 4);
  assert.deepEqual(picked, { hideDone: true, collections: 'wymans-classic-cars', places: true });
  assert.deepEqual(toggleCollection(picked, 'wymans-classic-cars', 4), state);
  assert.equal(toggleCollection(picked, 'wymans-classic-cars', 1).collections, 'wymans-classic-cars');
});
