import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missableEntries, stageOf, groupEntries } from '../../src/js/missables.js';

const av = (fromChapter, untilChapter, missable = 'permanent') => ({ fromChapter, untilChapter, missable, sources: ['x'] });
const spawn = (id, availability) => ({ id, availability, place: id });
const col = {
  id: 'c',
  items: [
    { id: 'gone-after-2', name: 'B', availability: av(1, 2), spawns: [] },
    { id: 'temporary-3', name: 'T', availability: av(2, 3, 'temporary'), spawns: [] },
    { id: 'always', name: 'A', availability: av(1, null, 'no'), spawns: [] },
    { id: 'open-ended', name: 'O', availability: av(4, null, 'unknown'), spawns: [] },
    { id: 'later', name: 'L', availability: av(5, 6), spawns: [] },
    { id: 'choice', name: 'Ch', availability: av(null, null, 'permanent'), spawns: [] },
    { id: 'copies', name: 'C', spawns: [spawn('copies--story', av(1, 1)), spawn('copies--shop', undefined)] },
    { id: 'only-copy', name: 'Z', spawns: [spawn('only-copy--story', av(1, 2, 'unknown'))] },
  ],
};

test('only closing windows become missables; open-ended and never-missable items do not', () => {
  const ids = missableEntries([col]).map((e) => e.spawn?.id || e.item.id);
  assert.deepEqual(ids.sort(), ['choice', 'copies--story', 'gone-after-2', 'later', 'only-copy--story', 'temporary-3']);
});

test('a limited copy notes when other copies remain', () => {
  const e = missableEntries([col]);
  assert.equal(e.find((x) => x.spawn?.id === 'copies--story').othersRemain, true);
  assert.equal(e.find((x) => x.spawn?.id === 'only-copy--story').othersRemain, false);
});

test('chapter boundaries: last chance, open, closed and later', () => {
  const e = (from, until) => ({ availability: av(from, until) });
  assert.equal(stageOf(e(1, 2), 2), 'last-chance');
  assert.equal(stageOf(e(1, 3), 2), 'open');
  assert.equal(stageOf(e(1, 1), 2), 'closed');
  assert.equal(stageOf(e(3, 4), 2), 'later');
  assert.equal(stageOf(e(2, 2), 2), 'last-chance', 'a one-chapter window in its own chapter');
  assert.equal(stageOf(e(1, 2), null), 'unknown');
  assert.equal(stageOf(e(null, null), 3), 'event', 'missable by a choice, whatever the chapter');
  assert.equal(stageOf(e(null, null), null), 'event');
  assert.equal(stageOf(e(4, null), 3), 'later');
});

test('grouping puts permanent before temporary and limited copies last, and can hide completed', () => {
  const entries = missableEntries([col]);
  const g = groupEntries(entries, 2, {});
  assert.deepEqual(g['last-chance'].map((x) => x.spawn?.id || x.item.id), ['gone-after-2', 'only-copy--story']);
  assert.deepEqual(g.open.map((x) => x.item.id), ['temporary-3']);
  assert.deepEqual(g.closed.map((x) => x.spawn?.id), ['copies--story']);
  assert.deepEqual(g.later.map((x) => x.item.id), ['later']);
  assert.deepEqual(g.event.map((x) => x.item.id), ['choice']);
  const hidden = groupEntries(entries, 2, { isDone: (id) => id === 'gone-after-2', hideDone: true });
  assert.ok(!hidden['last-chance'].some((x) => x.item.id === 'gone-after-2'));
});
