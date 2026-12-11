// Data checks for Kenton's Treasures and Underwater Discoveries (#28).
// Research and sources: docs/collections/kentons-treasures.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const { collections, places } = loadCatalogFiles();
const kt = collections['kentons-treasures'];
const ud = collections['underwater-discoveries'];
const count = (list, key) => list.reduce((m, x) => ({ ...m, [x[key]]: (m[x[key]] || 0) + 1 }), {});
const spawnsOf = (c) => c.items.flatMap((it) => it.spawns);

test("Kenton's Treasures: 41 pieces in the 7 reported sets, reported not confirmed", () => {
  assert.equal(kt.items.length, 41);
  assert.equal(kt.total.count, 41);
  assert.equal(kt.total.status, 'reported');
  assert.deepEqual(count(kt.items, 'group'), { noche: 7, 'etica-laxa': 5, 'cinco-torres': 6, lujuriosa: 6, 'santa-sierra': 6, bobcat: 6, belpoint: 5 });
  assert.equal(kt.groups.length, 7);
});

test('Underwater Discoveries: 33 sites, reported not confirmed', () => {
  assert.equal(ud.items.length, 33);
  assert.equal(ud.total.count, 33);
  assert.equal(ud.total.status, 'reported');
  assert.deepEqual(count(ud.items, 'group'), { burg: 5, kenton: 6, remains: 4, landmarks: 5, wrecks: 13 });
});

test('every piece is named by both set guides; every discovery by all three list guides', () => {
  for (const it of kt.items) for (const s of ['keengamer-kenton', 'powerpyx-kenton']) assert.ok(it.sources.includes(s), `${it.id} lacks ${s}`);
  for (const it of ud.items) for (const s of ['gfinity', 'powerpyx-underwater', 'gamingnet']) assert.ok(it.sources.includes(s), `${it.id} lacks ${s}`);
});

test('dive site positions are approximate and say how they were derived (#60)', () => {
  for (const s of [...spawnsOf(kt), ...spawnsOf(ud)]) {
    if (s.coords) {
      assert.equal(s.coords.precision, 'area', s.id);
      assert.ok(['atlasvi-derived', 'gtadb-landmarks'].includes(s.coords.source), s.id);
    }
    assert.equal(s.verifiedInGame, false, s.id);
    assert.ok(s.tags.includes('underwater'), `${s.id} is tagged underwater`);
  }
});

test('shared wrecks link both ways without double counting', () => {
  const udSpawns = new Map(spawnsOf(ud).map((s) => [s.id, s]));
  const ktSpawns = new Map(spawnsOf(kt).map((s) => [s.id, s]));
  const wrecks = new Set(['noche', 'etica-laxa', 'cinco-torres', 'lujuriosa', 'santa-sierra']);
  for (const it of kt.items) {
    const linked = wrecks.has(it.group);
    assert.equal(Boolean(it.spawns[0].sameAs), linked, `${it.id} sameAs`);
    if (linked) assert.ok(udSpawns.has(it.spawns[0].sameAs), `${it.id} points at a discovery site`);
  }
  // Each Kenton wreck discovery points at its set; Ocio is not a set.
  const kentonGroup = ud.items.filter((it) => it.group === 'kenton');
  for (const it of kentonGroup) {
    if (it.id === 'ud-nuestra-senora-del-ocio') { assert.equal(it.related, undefined); continue; }
    assert.equal(it.related.length, 1);
    const set = it.related[0].split('/')[1];
    assert.ok(wrecks.has(set), it.id);
    assert.ok(ktSpawns.has(it.spawns[0].sameAs), `${it.id} sameAs`);
  }
  // Open-water sets are not discoveries.
  for (const name of ['Bobcat Dive Site', 'Belpoint Strait']) assert.ok(!ud.items.some((it) => it.name === name), name);
});

test('availability: sets are reported not missable; discovery missability stays unknown', () => {
  assert.equal(kt.availability.missable, 'no');
  for (const it of kt.items) assert.ok(it.availability.sources.length, it.id);
  assert.ok(kt.items.filter((it) => ['bobcat', 'belpoint'].includes(it.group)).every((it) => it.availability.fromChapter === 3));
  assert.equal(ud.availability.missable, 'unknown');
});

test("Kenton's shop is a sourced non-collectible place", () => {
  const shop = places.places.find((p) => p.id === 'kentons-shop');
  assert.ok(shop);
  assert.equal(shop.coords.source, 'gtadb-landmarks');
  assert.equal(shop.coords.sourceRef, 'L4394');
  assert.equal(shop.coords.precision, 'landmark');
});

test('the 100% goal counts 5 of the 7 sets, as reported', async () => {
  const { index } = loadCatalogFiles();
  const goal = index.goals.find((g) => g.id === 'kentons-sets-100');
  assert.ok(goal);
  assert.equal(goal.unit, 'groups');
  assert.equal(goal.required, 5);
  assert.equal(goal.status, 'reported');
  assert.deepEqual(goal.members.map((m) => m.split('/')[1]).sort(), kt.groups.map((g) => g.id).sort());
});
