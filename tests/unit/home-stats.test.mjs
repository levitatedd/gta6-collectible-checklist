// Home's next-adventure shortcuts and Completionist Stats (#58).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, collectedThisWeek, collectionsFinished, milestoneSteps, nextMilestone, continueTarget, coverage } from '../../src/js/home-stats.js';

const col = (id, n, spawns = 1) => ({
  id, items: Array.from({ length: n }, (_, i) => ({ id: `${id}-${i}`, spawns: Array.from({ length: spawns }, (_, j) => ({ id: `${id}-${i}-s${j}`, coords: j === 0 ? { x: 0, y: 0 } : null })) })),
});
const prog = (entries = {}) => ({
  isDone: (id) => Boolean(entries[id]),
  doneAt: (id) => entries[id] ?? null,
});

test('the week starts on Monday at local midnight', () => {
  const wed = new Date(2026, 11, 9, 15, 30); // Wednesday
  assert.deepEqual(weekStart(wed), new Date(2026, 11, 7));
  const sun = new Date(2026, 11, 13, 23, 59); // Sunday still belongs to that week
  assert.deepEqual(weekStart(sun), new Date(2026, 11, 7));
  const mon = new Date(2026, 11, 14, 0, 0);
  assert.deepEqual(weekStart(mon), new Date(2026, 11, 14));
});

test('items this week count completed items once, by their timestamp', () => {
  const a = col('a', 3, 3);
  const now = new Date(2026, 11, 10, 12);
  const p = prog({
    'a-0': new Date(2026, 11, 8).toISOString(), // this week
    'a-1': new Date(2026, 11, 6, 23).toISOString(), // last Sunday
    'a-2': new Date(0).toISOString(), // migrated without a real time
    'a-0::stage': new Date(2026, 11, 9).toISOString(), // stage ticks are not items
    'a-1-s1': new Date(2026, 11, 9).toISOString(), // nor location ticks
  });
  assert.equal(collectedThisWeek([a], p, now), 1);
  assert.equal(collectedThisWeek([a], prog(), now), 0);
  assert.equal(collectedThisWeek([a], prog({ 'a-0': 'not a date' }), now), 0);
});

test('collections finished ignore empty collections', () => {
  const a = col('a', 2); const b = col('b', 1); const empty = col('e', 0);
  assert.deepEqual(collectionsFinished([a, b, empty], prog({ 'b-0': 'x' })), { done: 1, total: 2 });
  assert.deepEqual(collectionsFinished([], prog()), { done: 0, total: 0 });
});

test('milestones start at 10 and stop at the tracked total', () => {
  assert.deepEqual(milestoneSteps(8), [8]);
  assert.deepEqual(milestoneSteps(30), [10, 25, 30]);
  assert.deepEqual(milestoneSteps(173), [10, 25, 50, 100, 150, 173]);
  assert.deepEqual(milestoneSteps(0), []);
  assert.deepEqual(nextMilestone(0, 173), { target: 10, from: 0, left: 10, all: false });
  assert.deepEqual(nextMilestone(10, 173), { target: 25, from: 10, left: 15, all: false });
  assert.deepEqual(nextMilestone(160, 173), { target: 173, from: 150, left: 13, all: true });
  assert.equal(nextMilestone(173, 173), null, 'all complete');
  assert.equal(nextMilestone(0, 0), null, 'empty catalog');
});

test('continue collecting picks the last collection, a first one, or nothing', () => {
  const a = col('a', 2); const b = col('b', 2); const c = col('c', 1);
  const cols = [a, b, c];
  assert.deepEqual(continueTarget(cols, prog(), null), { collection: a, reason: 'start' }, 'new player: first unfinished');
  assert.deepEqual(continueTarget(cols, prog(), 'b'), { collection: b, reason: 'continue' }, 'opened but nothing ticked yet');
  const t1 = new Date(2026, 0, 1).toISOString(); const t2 = new Date(2026, 0, 2).toISOString();
  assert.equal(continueTarget(cols, prog({ 'a-0': t1, 'b-0': t2 }), null).collection, b, 'no last: latest completion');
  // Last collection finished: move on to the most recent unfinished one.
  assert.deepEqual(continueTarget(cols, prog({ 'c-0': t2, 'a-0': t1 }), 'c'), { collection: a, reason: 'next' });
  // Last collection hidden or removed from the catalog.
  assert.equal(continueTarget([a, b], prog({ 'b-0': t1 }), 'gone').collection, b);
  // All complete, or nothing visible.
  assert.equal(continueTarget([c], prog({ 'c-0': t1 }), 'c'), null);
  assert.equal(continueTarget([], prog(), null), null);
});

test('coverage counts reported spots and mapped spots per collection', () => {
  const cov = coverage([col('a', 2, 3), col('b', 1, 1)]);
  assert.equal(cov.spots, 7);
  assert.equal(cov.mapped, 3);
  assert.deepEqual(cov.rows.map((r) => [r.collection.id, r.spots, r.mapped]), [['a', 6, 2], ['b', 1, 1]]);
});
