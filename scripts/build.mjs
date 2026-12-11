#!/usr/bin/env node
// Builds the site into dist/.
//   node scripts/build.mjs                         # dev build
//   node scripts/build.mjs --env staging --version 0.1.0-staging --build abc1234def56
//   node scripts/build.mjs --env production --version 0.1.0 --build abc1234def56 --changelog notes.json --tiles .cache/tiles
import { parseArgs } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './lib/build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({
  options: {
    env: { type: 'string', default: 'dev' },
    out: { type: 'string', default: 'dist' },
    version: { type: 'string', default: process.env.APP_VERSION || 'dev' },
    build: { type: 'string', default: process.env.APP_BUILD || 'dev' },
    changelog: { type: 'string' },
    tiles: { type: 'string' },
  },
});

try {
  const info = buildSite({
    src: join(root, 'src'),
    out: resolve(root, values.out),
    env: values.env,
    version: values.version,
    build: values.build,
    changelog: values.changelog && resolve(values.changelog),
    tiles: values.tiles && resolve(values.tiles),
  });
  console.log(`Built ${info.env} (base ${info.basePath}) version ${info.version}, build ${info.build}${info.mapTiles ? ' with map tiles' : ''} into ${values.out}/`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
