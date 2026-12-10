import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSite } from '../../scripts/lib/build.mjs';
import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const root = new URL('../../', import.meta.url).pathname;
const def = JSON.parse(readFileSync(join(root, 'src/data/maps/leonida.json'), 'utf8'));

// GTADB's renderer (maps/maps.js): px = (x + 16384) * 1024 * 2^z / 32768, py = (16384 - y) * same.
const gtadbPixel = (x, y, z) => [(x + 16384) * 1024 * 2 ** z / 32768, (16384 - y) * 1024 * 2 ** z / 32768];
const ourPixel = (x, y, z) => [2 ** z * (def.crs.a * x + def.crs.b), 2 ** z * (def.crs.c * y + def.crs.d)];

test('our map projection matches GTADB tile placement exactly', () => {
  for (const [x, y] of [[0, 0], [1409.4, 2803.2], [-12031, 12031], [5119, -10239]]) {
    for (const z of [0, 3, 5]) assert.deepEqual(ourPixel(x, y, z), gtadbPixel(x, y, z));
  }
});

test('map bounds stay inside the tile set at every native zoom', () => {
  // GTADB "day" tile ranges [[minX, minY], [maxX, maxY]] per zoom (maps/maps.js tileRanges).
  const ranges = { 0: [[0, 0], [2, 3]], 1: [[1, 1], [5, 6]], 2: [[2, 2], [10, 12]], 3: [[4, 4], [20, 25]], 4: [[8, 8], [41, 51]], 5: [[17, 17], [83, 103]] };
  const [[south, west], [north, east]] = def.bounds;
  for (const [z, [[minX, minY], [maxX, maxY]]] of Object.entries(ranges)) {
    const [x0, y0] = ourPixel(west, north, Number(z)).map((p) => Math.floor(p / 256));
    const [x1, y1] = ourPixel(east, south, Number(z)).map((p) => Math.floor(p / 256));
    assert.ok(x0 >= minX && y0 >= minY && x1 <= maxX && y1 <= maxY, `z${z}: tiles ${x0},${y0}..${x1},${y1} outside ${minX},${minY}..${maxX},${maxY}`);
  }
});

test('every catalog marker lies inside the map bounds', () => {
  const { collections } = loadCatalogFiles();
  const [[south, west], [north, east]] = def.bounds;
  for (const c of Object.values(collections)) for (const it of c.items) for (const s of it.spawns) {
    if (!s.coords) continue;
    assert.ok(s.coords.x >= west && s.coords.x <= east && s.coords.y >= south && s.coords.y <= north, s.id);
  }
});

test('a build with tiles copies the pinned tile set and marks it available', () => {
  const tiles = mkdtempSync(join(tmpdir(), 'gta6-tiles-'));
  const set = join(tiles, def.tiles.id);
  mkdirSync(join(set, '0'), { recursive: true });
  writeFileSync(join(set, '0', '0,0,0.jpg'), 'x');
  writeFileSync(join(set, 'COMPLETE'), 'sha\n');
  const out = join(mkdtempSync(join(tmpdir(), 'gta6-out-')), 'site');
  const info = buildSite({ src: join(root, 'src'), out, env: 'dev', tiles });
  assert.equal(info.mapTiles, true);
  assert.ok(existsSync(join(out, 'tiles', def.tiles.id, '0', '0,0,0.jpg')));
  assert.ok(!existsSync(join(out, 'tiles', def.tiles.id, 'COMPLETE')));
  assert.match(readFileSync(join(out, 'tiles', '.htaccess'), 'utf8'), /immutable/);
  assert.throws(() => buildSite({ src: join(root, 'src'), out, env: 'dev', tiles: mkdtempSync(join(tmpdir(), 'empty-')) }), /fetch-map-tiles/);
});

test('a build without tiles says so', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'gta6-out-')), 'site');
  assert.equal(buildSite({ src: join(root, 'src'), out, env: 'dev' }).mapTiles, false);
});
