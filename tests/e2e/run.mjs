#!/usr/bin/env node
// Browser checks: builds production and staging, serves them the way DreamHost
// does (production at /, staging at /staging/ on the same origin) and walks
// through the app in headless Chromium at phone and desktop widths.
//
//   npm run e2e                                  # Playwright from node_modules or NODE_PATH
//   NODE_PATH=$(npm root -g) npm run e2e         # cloud sessions (Playwright preinstalled)
//   npm run e2e -- 70-pwa                        # only files whose name contains 70-pwa
//
// Screenshots go to test-results/. Exit code is non-zero if any check fails.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSite } from '../../scripts/lib/build.mjs';
import { startServer } from '../../scripts/serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'test-results');
mkdirSync(out, { recursive: true });

// The map checks need the real base map tiles (fetched once into .cache/tiles).
const tiles = join(root, '.cache', 'tiles');
execFileSync(process.execPath, [join(root, 'scripts', 'fetch-map-tiles.mjs'), '--cache', tiles], { stdio: 'inherit' });
buildSite({ src: join(root, 'src'), out: join(root, 'dist', 'e2e-production'), env: 'production', version: '0.0.0', build: '0000000', tiles });
buildSite({ src: join(root, 'src'), out: join(root, 'dist', 'e2e-staging'), env: 'staging', version: '0.0.0-staging', build: '0000000' });
// A dev build with a test-only collection that uses every optional catalog
// field (tests/fixtures), served at /fixture/. Never shipped.
const fixtureOut = join(root, 'dist', 'e2e-fixture');
buildSite({ src: join(root, 'src'), out: fixtureOut, env: 'dev', version: '0.0.0', build: '0000000' });
{
  const fx = (name) => readFileSync(join(root, 'tests', 'fixtures', name), 'utf8');
  writeFileSync(join(fixtureOut, 'data', 'collections', 'test-contracts.json'), fx('contract-collection.json'));
  writeFileSync(join(fixtureOut, 'data', 'places.json'), fx('contract-places.json'));
  const index = JSON.parse(readFileSync(join(fixtureOut, 'data', 'catalog.json'), 'utf8'));
  index.collections.push({ id: 'test-contracts', file: 'collections/test-contracts.json' });
  index.places = 'places.json';
  index.goals = [{ id: 'goal-fixture', title: 'Fixture goal', members: ['test-contracts', 'rwl-bravado-banshee'], required: 2, status: 'reported', note: 'Fixture goal note.', sources: ['test-contracts/fixture'] },
    { id: 'goal-fixture-sets', title: 'Fixture sets', unit: 'groups', members: ['test-contracts/set-a'], required: 1, status: 'reported', sources: ['test-contracts/fixture'] }];
  writeFileSync(join(fixtureOut, 'data', 'catalog.json'), JSON.stringify(index));
}
// A dev build at /upd/ that tests/e2e/70-pwa rebuilds to check app updates (#9).
const updateOut = join(root, 'dist', 'e2e-update');
buildSite({ src: join(root, 'src'), out: updateOut, env: 'dev', version: '0.0.0', build: '0000000' });
const server = await startServer({ mounts: { '/': join(root, 'dist', 'e2e-production'), '/staging/': join(root, 'dist', 'e2e-staging'), '/fixture/': fixtureOut, '/upd/': updateOut } });
const origin = `http://127.0.0.1:${server.address().port}`;

let pass = 0;
let fail = 0;
const failures = [];
export function check(name, ok, detail = '') {
  if (ok) pass++;
  else { fail++; failures.push(`${name}${detail ? ` (${detail})` : ''}`); }
  console.log(`  ${ok ? 'ok   ' : 'FAIL '} ${name}${ok || !detail ? '' : `  (${detail})`}`);
}

const browser = await chromium.launch();
const ctx = {
  origin,
  root,
  updateOut,
  browser,
  check,
  out,
  // A fresh phone-sized page. Collects console errors and CSP violations.
  async page({ width = 402, height = 874, base = '/', hash = '', scale = 1, reducedMotion = 'reduce' } = {}) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: width < 760, isMobile: width < 760, reducedMotion });
    const page = await context.newPage();
    page.errors = [];
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
    page.on('pageerror', (e) => page.errors.push(String(e)));
    await page.goto(`${origin}${base}${hash}`);
    await page.waitForSelector('.tabbar');
    return page;
  },
  async shot(page, name) {
    await page.screenshot({ path: join(out, `${name}.png`), fullPage: false });
  },
  async noHorizontalOverflow(page) {
    return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  },
  // Every visible button/link/input must be at least 44px in one dimension and 40px in the other.
  async smallTargets(page, selector = 'a, button, input, select, [role="button"]') {
    return page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((el) => {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (!r.width || !r.height || style.visibility === 'hidden' || el.closest('[hidden], .leaflet-control-attribution, .skip-link')) return false;
      if (el.matches('input[type="checkbox"]') && el.closest('.switch')) return false;
      // Links inside a sentence are exempt (WCAG 2.5.8 inline exception).
      if (el.matches('p a, li > span a')) return false;
      return Math.max(r.width, r.height) < 44 || Math.min(r.width, r.height) < 40;
    }).map((el) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`), selector);
  },
};

try {
  const dir = dirname(fileURLToPath(import.meta.url));
  // Optional filters: node tests/e2e/run.mjs 70-pwa runs only matching files.
  const only = process.argv.slice(2);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.e2e.mjs') && (!only.length || only.some((o) => f.includes(o)))).sort()) {
    const mod = await import(pathToFileURL(join(dir, file)));
    console.log(`\n${mod.title || file}`);
    try {
      await mod.default(ctx);
    } catch (e) {
      check(`${file} ran to the end`, false, e.message.split('\n').slice(0, 4).join(' '));
    }
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) {
  console.log(`Failed:\n  - ${failures.join('\n  - ')}`);
  process.exit(1);
}
