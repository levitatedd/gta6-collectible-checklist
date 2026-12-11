// Unique Playlists (#26): the research claims the data relies on.
// Provenance: docs/collections/unique-playlists.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCollection } from '../../src/js/catalog/validate.js';
import { progressKeys } from '../../src/js/catalog/types.js';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const { index, collections } = loadCatalogFiles();
const c = collections['unique-playlists'];
const item = (id) => c.items.find((it) => it.id === id);
const sniper = () => item('upl-sniper-of-la-perle');
const vault = () => item('upl-vault-radio');

test('the collection is listed in the catalog and passes validation', () => {
  assert.ok(index.collections.some((e) => e.id === 'unique-playlists'));
  assert.deepEqual(validateCollection(JSON.parse(JSON.stringify(c))), []);
});

test('two playlists, reported (not confirmed) by guides', () => {
  assert.equal(c.items.length, 2);
  assert.equal(c.total.count, 2);
  assert.equal(c.total.status, 'reported', 'only "confirmed" after an in-game check');
  assert.deepEqual(c.items.map((it) => it.name), ['The Sniper of La Perle', 'The Vault Radio']);
});

test('The Sniper of La Perle needs all four flyers, each ticked separately', () => {
  const s = sniper();
  assert.equal(s.locationRule, 'all');
  assert.equal(s.spawns.length, 4);
  assert.ok(s.spawns.every((sp) => sp.kind === 'required'));
  assert.deepEqual(s.spawns.map((sp) => sp.place), ["Aunt Zola's Soul Food", 'Twa Ponya Tattoo', 'Drip Drops clothing store', 'Jack of Hearts recording studio']);
  const keys = progressKeys(c);
  for (const sp of s.spawns) assert.ok(keys.includes(sp.id), `${sp.id} has its own progress key`);
});

test('The Vault Radio needs one poster', () => {
  const v = vault();
  assert.equal(v.locationRule ?? 'any', 'any');
  assert.equal(v.spawns.length, 1);
  assert.equal(v.spawns[0].kind, 'primary');
  assert.ok(v.conflicts.some((t) => t.includes('GTABoss')), 'the three-poster report is recorded as a conflict');
});

test('both are unlocked by scanning', () => {
  for (const it of c.items) assert.equal(it.acquisition.method, 'scan');
});

test('the Jack of Hearts flyer is gated to Chapter 3, with sources', () => {
  const jack = sniper().spawns.find((sp) => sp.id.endsWith('--jack-of-hearts'));
  assert.equal(jack.availability.fromChapter, 3);
  assert.ok(jack.availability.sources.length >= 2);
  assert.equal(sniper().availability.fromChapter, 3);
});

test('missability stays unknown: no guide settles it', () => {
  assert.equal(c.availability.missable, 'unknown');
  for (const it of c.items) assert.notEqual(it.availability?.missable, 'no');
  for (const sp of c.items.flatMap((it) => it.spawns)) assert.notEqual(sp.availability?.missable, 'no');
});

test('markers only at cited GTADB landmarks; nothing is verified in-game yet', () => {
  const spawns = c.items.flatMap((it) => it.spawns);
  const withCoords = spawns.filter((sp) => sp.coords);
  assert.deepEqual(withCoords.map((sp) => sp.coords.sourceRef).sort(), ['L172', 'L556']);
  for (const sp of withCoords) {
    assert.equal(sp.coords.source, 'gtadb-landmarks');
    assert.equal(sp.coords.precision, 'landmark');
  }
  assert.ok(spawns.every((sp) => sp.verifiedInGame === false));
});

test('every location is reported by at least two guides', () => {
  for (const sp of c.items.flatMap((it) => it.spawns)) {
    assert.ok(sp.sources.filter((id) => id !== 'gtadb-landmarks').length >= 2, sp.id);
  }
});
