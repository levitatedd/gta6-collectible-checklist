// Data checks for the reading collections (#27): Magazines, Books & Comics,
// Book Swaps and Style Magazines. These pin down what the research established
// (docs/collections/magazines-books-comics.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const { index, collections } = loadCatalogFiles();
const mbc = collections['magazines-books-comics'];
const swaps = collections['book-swaps'];
const styles = collections['style-magazines'];
const ours = [mbc, swaps, styles];
const allSpawns = (c) => c.items.flatMap((it) => it.spawns);

test('all three reading collections are listed in the catalog', () => {
  for (const id of ['magazines-books-comics', 'book-swaps', 'style-magazines']) assert.ok(index.collections.some((e) => e.id === id), id);
});

test('Magazines, Books & Comics: 27 titles in three groups, each counted once however many copies it has', () => {
  assert.equal(mbc.items.length, 27);
  assert.equal(mbc.total.count, 27);
  const byGroup = Object.groupBy(mbc.items, (it) => it.group);
  assert.deepEqual(Object.fromEntries(Object.entries(byGroup).map(([g, l]) => [g, l.length])), { magazines: 11, books: 12, comics: 4 });
  assert.ok(allSpawns(mbc).length > mbc.items.length, 'extra copies are locations, not items');
  for (const it of mbc.items) {
    assert.equal(it.spawns.filter((s) => s.kind === 'primary').length, 1, it.id);
    assert.equal(it.acquisition.method, 'pickup', it.id);
  }
});

test('every title has a copy outside story-only places, so no title is missable', () => {
  for (const it of mbc.items) {
    assert.equal(it.availability.missable, 'no', it.id);
    const open = it.spawns.filter((s) => !s.availability || s.availability.untilChapter === null);
    assert.ok(open.length >= 1, `${it.id} needs at least one copy that stays available`);
    const primary = it.spawns.find((s) => s.kind === 'primary');
    assert.equal(primary.availability, undefined, `${it.id}: the primary copy should be the open-world one`);
  }
});

test("story copies carry chapter windows: Jason's House is Chapter 1 only", () => {
  const jason = allSpawns(mbc).filter((s) => s.id.endsWith('--jasons-house'));
  assert.equal(jason.length, 5);
  for (const s of jason) assert.deepEqual([s.availability.fromChapter, s.availability.untilChapter], [1, 1], s.id);
  for (const s of allSpawns(mbc).filter((x) => x.id.endsWith('--bayside-apartment'))) assert.equal(s.availability.untilChapter, 3, s.id);
});

test('Book Swaps: 7 swaps; positions from GTADB landmarks or our own screenshot matches (#60)', () => {
  assert.equal(swaps.items.length, 7);
  assert.equal(swaps.total.count, 7);
  for (const it of swaps.items) {
    assert.equal(it.acquisition.method, 'swap', it.id);
    assert.equal(it.spawns.length, 1, it.id);
    const c = it.spawns[0].coords;
    if (c) assert.ok(['gtadb-landmarks', 'atlasvi-derived'].includes(c.source), it.id);
    if (['bs-thighlander-a-tale-of-true-scotsmen', 'bs-humanity-vs-space'].includes(it.id)) assert.deepEqual([c.source, c.sourceRef], ['atlasvi-derived', 'powerpyx-swaps'], it.id);
    assert.ok(it.spawns[0].sources.length >= 3, `${it.id}: reported by several guides`);
  }
});

test('Style Magazines: 13 for Jason and 15 for Lucia, scanned, no tattoos yet', () => {
  assert.equal(styles.items.length, 28);
  assert.equal(styles.items.filter((it) => it.character === 'jason').length, 13);
  assert.equal(styles.items.filter((it) => it.character === 'lucia').length, 15);
  for (const it of styles.items) {
    assert.equal(it.group, it.character, it.id);
    assert.equal(it.acquisition.method, 'scan', it.id);
    assert.ok(!/tattoo/i.test(it.subtitle), it.id);
  }
});

test('the 30 of 34 reading goal spans both reading collections', () => {
  const goal = index.goals.find((g) => g.id === 'reading-100');
  assert.ok(goal);
  assert.deepEqual(goal.members, ['magazines-books-comics', 'book-swaps']);
  assert.equal(goal.required, 30);
  assert.equal(mbc.items.length + swaps.items.length, 34);
  assert.equal(goal.status, 'reported');
});

test('totals are reported, nothing claims an in-game check, markers come from GTADB landmarks or screenshot matches', () => {
  for (const c of ours) {
    assert.equal(c.total.status, 'reported', c.id);
    for (const s of allSpawns(c)) {
      assert.equal(s.verifiedInGame, false, s.id);
      if (s.coords) {
        assert.ok(['landmark', 'area'].includes(s.coords.precision), s.id);
        if (s.coords.source === 'gtadb-landmarks') assert.match(s.coords.sourceRef, /^L\d+$/, s.id);
        else assert.deepEqual([s.coords.source, s.coords.precision], ['atlasvi-derived', 'area'], s.id);
      }
    }
  }
});

test('every item and location cites a source, and source IDs do not clash with other collections', () => {
  const seen = new Map();
  for (const c of Object.values(collections)) for (const s of c.sources) {
    const prev = seen.get(s.id);
    if (prev) assert.equal(prev.url, s.url, `source ${s.id} means different things in different collections`);
    seen.set(s.id, s);
  }
  for (const c of ours) for (const it of c.items) {
    assert.ok(it.sources.length >= 2, `${it.id}: on at least two guides' lists`);
    for (const s of it.spawns) assert.ok(s.sources.length >= 1, s.id);
  }
});
