// Progress backup and restore (#7): file format, validation, merge and the
// round trip through the real progress store.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, parseBackup, mergeRecords, summarize, backupFilename, BACKUP_FORMAT, MAX_BACKUP_BYTES } from '../../src/js/views/backup.js';
import { createProgress } from '../../src/js/progress.js';

const memoryStorage = (initial = {}) => {
  const data = { ...initial };
  return { data, readJSON: (k) => (k in data ? data[k] : null), writeJSON: (k, v) => { data[k] = JSON.parse(JSON.stringify(v)); return true; } };
};
const info = { env: 'staging', version: '0.2.0-staging', build: 'abc1234' };
const T1 = '2026-11-01T10:00:00.000Z';
const T2 = '2026-11-05T10:00:00.000Z';
const file = (progress, extra = {}) => JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, exportedAt: T2, source: info, progress, ...extra });

const catalog = {
  collections: [
    { id: 'cars', title: 'Cars', shortTitle: 'Cars', completion: { label: 'Delivered' }, items: [{ id: 'car-a', spawns: [] }, { id: 'car-b', spawns: [] }] },
    { id: 'scans', title: 'Scans', completion: { label: 'Found' }, stages: [{ id: 'fee' }], items: [{ id: 'scan-a', locationRule: 'all', spawns: [{ id: 'scan-a--reef' }] }] },
  ],
};
catalog.collections.forEach((c) => c.items.forEach((it) => { it.collection = c; }));

test('round trip: export from one store, import into an empty one, identical progress', () => {
  const a = createProgress({ storage: memoryStorage() });
  a.set('car-a', true);
  a.set('scan-a--reef', true);
  a.set('scan-a::fee', true);
  a.set('future-collection-item', true); // an ID this catalog doesn't know
  const text = JSON.stringify(buildBackup(a.exportRecord(), info, new Date(T2)));
  const parsed = parseBackup(text);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.meta.env, 'staging');
  assert.equal(parsed.meta.exportedAt, T2);
  const bStore = memoryStorage();
  const b = createProgress({ storage: bStore });
  assert.equal(b.replaceAll(parsed.record), true);
  assert.deepEqual(b.exportRecord().items, a.exportRecord().items);
  // Persisted under the same single progress key, nowhere else.
  assert.deepEqual(Object.keys(bStore.data), ['progress']);
  assert.ok(createProgress({ storage: bStore }).isDone('future-collection-item'));
});

test('backup file names carry the environment and date', () => {
  assert.equal(backupFilename('production', new Date(T2)), 'gta6-checklist-progress-production-2026-11-05.json');
});

test('the backup holds only progress and build info, no preferences', () => {
  const b = buildBackup({ schema: 1, items: { x: { done: true, at: T1 } }, updatedAt: T1 }, info, new Date(T2));
  assert.deepEqual(Object.keys(b).sort(), ['exportedAt', 'format', 'formatVersion', 'progress', 'source']);
  assert.deepEqual(Object.keys(b.source).sort(), ['build', 'env', 'version']);
});

test('invalid files are rejected with a plain message', () => {
  const cases = [
    ['', /empty/],
    ['{not json', /valid JSON/],
    ['[]', /isn't a progress backup/],
    [JSON.stringify({ schema: 1, items: {} }), /isn't a progress backup/],
    [JSON.stringify({ format: 'something-else', formatVersion: 1, progress: { schema: 1, items: {} } }), /isn't a progress backup/],
    [JSON.stringify({ format: BACKUP_FORMAT, progress: { schema: 1, items: {} } }), /format version/],
    [file({ schema: 1, items: {} }, { formatVersion: 2 }), /newer version/],
    [file({ schema: 2, items: {} }), /newer version/],
    [file(null), /no progress/],
    [file({ schema: 1, items: [] }), /can't be read/],
    [file({ schema: 0, items: {} }), /can't be read/],
    ['x'.repeat(MAX_BACKUP_BYTES + 1), /too large/],
  ];
  for (const [text, message] of cases) {
    const r = parseBackup(text);
    assert.equal(r.ok, false, text.slice(0, 60));
    assert.match(r.error, message, text.slice(0, 60));
  }
});

test('a rejected import leaves progress untouched', () => {
  const p = createProgress({ storage: memoryStorage() });
  p.set('car-a', true);
  const before = p.exportRecord();
  assert.equal(parseBackup(file({ schema: 2, items: {} })).ok, false);
  assert.equal(p.replaceAll({ schema: 2, items: {} }), false);
  assert.equal(p.replaceAll(null), false);
  assert.deepEqual(p.exportRecord(), before);
});

test('damaged entries are skipped and counted; bad dates become unknown', () => {
  const r = parseBackup(file({ schema: 1, items: {
    'car-a': { done: true, at: T1 },
    'car-b': { done: true, at: 'yesterday' },
    'bad-1': { done: 'yes' },
    'bad-2': null,
    'bad-3': { done: false },
    ['x'.repeat(201)]: { done: true },
    'bad\u0000key': { done: true },
  } }));
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.record.items).sort(), ['car-a', 'car-b']);
  assert.equal(r.record.items['car-b'].at, null);
  assert.equal(r.dropped, 5);
});

test('retired IDs in a backup move to their replacements', () => {
  const r = parseBackup(file({ schema: 1, items: { 'old-car': { done: true, at: T1 } } }), { replacements: new Map([['old-car', 'car-a']]) });
  assert.deepEqual(Object.keys(r.record.items), ['car-a']);
});

test('merge keeps everything done in either, with the earlier time', () => {
  const current = { schema: 1, items: { 'car-a': { done: true, at: T2 }, 'scan-a': { done: true, at: T1 } }, updatedAt: T2 };
  const incoming = { schema: 1, items: { 'car-a': { done: true, at: T1 }, 'car-b': { done: true, at: T2 }, 'mystery': { done: true, at: null } }, updatedAt: T1 };
  const m = mergeRecords(current, incoming);
  assert.deepEqual(Object.keys(m.items).sort(), ['car-a', 'car-b', 'mystery', 'scan-a']);
  assert.equal(m.items['car-a'].at, T1);
  assert.equal(m.items['scan-a'].at, T1);
  // Inputs are not mutated.
  assert.equal(current.items['car-a'].at, T2);
});

test('replace swaps the whole record and undo restores it in one step', () => {
  const p = createProgress({ storage: memoryStorage() });
  p.set('car-a', true);
  p.set('car-b', true);
  const events = [];
  p.subscribe((ids) => events.push(ids));
  const before = p.exportRecord();
  assert.equal(p.replaceAll({ schema: 1, items: { 'scan-a': { done: true, at: T1 } }, updatedAt: T1 }), true);
  assert.deepEqual(events, [null], 'one change event');
  assert.equal(p.isDone('car-a'), false);
  assert.equal(p.isDone('scan-a'), true);
  p.replaceAll(before);
  assert.equal(p.isDone('car-a'), true);
  assert.equal(p.isDone('scan-a'), false);
});

test('summary counts items per collection and keys no collection owns', () => {
  const s = summarize(catalog, { schema: 1, items: {
    'car-a': { done: true }, 'scan-a--reef': { done: true }, 'scan-a::fee': { done: true }, 'from-a-later-catalog': { done: true },
  } });
  assert.deepEqual(s.collections.map((c) => [c.id, c.done, c.total, c.label]), [['cars', 1, 2, 'delivered'], ['scans', 0, 1, 'found']]);
  assert.equal(s.done, 1);
  assert.equal(s.keys, 4);
  assert.equal(s.unknown, 1);
});
