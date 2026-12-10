import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateProgress, createProgress } from '../../src/js/progress.js';

const memoryStorage = (initial = {}) => {
  const data = { ...initial };
  return { data, readJSON: (k) => (k in data ? data[k] : null), writeJSON: (k, v) => { data[k] = JSON.parse(JSON.stringify(v)); return true; } };
};

test('empty storage starts with no progress', () => {
  const { record, notes } = migrateProgress(null);
  assert.deepEqual(record.items, {});
  assert.deepEqual(notes, []);
});

test('malformed storage is reported, and the unreadable copy is kept', () => {
  const storage = memoryStorage({ progress: { __malformed: '{oops' } });
  const p = createProgress({ storage });
  assert.ok(p.notes.includes('malformed'));
  assert.equal(p.isDone('a'), false);
  const backup = Object.keys(storage.data).find((k) => k.startsWith('progress.unreadable-'));
  assert.ok(backup, 'keeps a copy of the unreadable value');
  assert.deepEqual(storage.data[backup], { __malformed: '{oops' });
});

test('an older list-of-IDs record is migrated to schema 1', () => {
  const storage = memoryStorage({ progress: ['a', 'b', 42] });
  const p = createProgress({ storage });
  assert.ok(p.isDone('a') && p.isDone('b'));
  assert.equal(storage.data.progress.schema, 1);
});

test('progress for IDs the catalog no longer has is kept, not deleted', () => {
  const storage = memoryStorage({ progress: { schema: 1, items: { gone: { done: true, at: 'x' }, a: { done: true, at: 'y' } } } });
  const p = createProgress({ storage });
  p.set('b', true);
  assert.ok(storage.data.progress.items.gone, 'unknown IDs survive a save');
  assert.equal(p.count([{ id: 'a' }, { id: 'b' }, { id: 'c' }]), 2, 'counts only items it is asked about');
});

test('retired IDs with a replacement carry their progress over', () => {
  const storage = memoryStorage({ progress: { schema: 1, items: { old: { done: true, at: 't' } } } });
  const p = createProgress({ storage, replacements: new Map([['old', 'new']]) });
  assert.ok(p.isDone('new'));
  assert.equal(storage.data.progress.items.old, undefined);
});

test('progress from a newer app version is read but never overwritten', () => {
  const stored = { schema: 99, items: { a: { done: true, at: 't' } }, extra: 'future' };
  const storage = memoryStorage({ progress: stored });
  const p = createProgress({ storage });
  assert.ok(p.isDone('a'));
  assert.equal(p.readOnly, true);
  assert.equal(p.set('b', true), false);
  assert.deepEqual(storage.data.progress, stored);
});

test('toggle, reset and restore (undo) round-trip', () => {
  const storage = memoryStorage();
  const p = createProgress({ storage });
  const seen = [];
  p.subscribe((ids) => seen.push(ids));
  p.toggle('a');
  p.toggle('b');
  assert.ok(p.isDone('a') && p.isDone('b'));
  p.toggle('b');
  assert.equal(p.isDone('b'), false);
  const snap = p.snapshot(['a', 'b']);
  assert.deepEqual(p.reset(['a', 'b']), ['a']);
  assert.equal(p.isDone('a'), false);
  p.restore(snap);
  assert.ok(p.isDone('a'));
  assert.equal(storage.data.progress.items.a.done, true);
  assert.deepEqual(seen.slice(0, 3), [['a'], ['b'], ['b']]);
});

test('catalog revision 2 moves Cypher progress from the mistyped revision 1 ID', async () => {
  const { loadCatalogFiles } = await import('../../tools/catalog-files.mjs');
  const { indexCatalog } = await import('../../src/js/catalog/load.js');
  const { index, collections } = loadCatalogFiles();
  const cat = indexCatalog(index, collections);
  const storage = memoryStorage({ progress: { schema: 1, items: { 'rwl-bermacht-cypher': { done: true, at: 't' } } } });
  const p = createProgress({ storage, replacements: cat.replacements });
  assert.ok(p.isDone('rwl-ubermacht-cypher'));
  assert.ok(cat.items.has('rwl-ubermacht-cypher'));
});
