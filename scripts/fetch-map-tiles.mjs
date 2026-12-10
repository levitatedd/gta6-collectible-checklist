#!/usr/bin/env node
// Downloads the GTADB base map tiles named in src/data/maps/leonida.json into
// a local cache (default .cache/tiles/<tile id>/), at the pinned commit only.
// GTADB asks people to self-host its files rather than load them from
// gtadb.org, so the build copies these into the site (see docs/map.md).
//   node scripts/fetch-map-tiles.mjs [--cache .cache/tiles]
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = new URL('..', import.meta.url).pathname;
const { values } = parseArgs({ options: { cache: { type: 'string', default: join(root, '.cache', 'tiles') } } });
const map = JSON.parse(readFileSync(join(root, 'src/data/maps/leonida.json'), 'utf8'));
const commit = /commit ([0-9a-f]{40})/.exec(map.tiles.source)[1];
const [minZ, maxZ] = map.tiles.zooms;
const out = resolve(values.cache, map.tiles.id);
if (existsSync(join(out, 'COMPLETE'))) {
  console.log(`Tiles already cached in ${out}`);
  process.exit(0);
}
const work = resolve(values.cache, `.git-${commit.slice(0, 12)}`);
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const git = (...args) => execFileSync('git', args, { cwd: work, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, GIT_LFS_SKIP_SMUDGE: '1' } });
git('init', '-q');
git('remote', 'add', 'origin', 'https://github.com/rolux/gtadb.org');
git('sparse-checkout', 'set', '--no-cone', 'LICENSE-DATA', ...Array.from({ length: maxZ - minZ + 1 }, (_, i) => `maps/tiles/6/day/${minZ + i}/`));
git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', commit);
git('checkout', '-q', 'FETCH_HEAD');
rmSync(out, { recursive: true, force: true });
cpSync(join(work, 'maps/tiles/6/day'), out, { recursive: true });
cpSync(join(work, 'LICENSE-DATA'), join(out, 'LICENSE-DATA.txt'));
writeFileSync(join(out, 'COMPLETE'), `${commit}\n`);
rmSync(work, { recursive: true, force: true });
console.log(`Fetched GTADB tiles z${minZ}-${maxZ} at ${commit.slice(0, 12)} into ${out}`);
