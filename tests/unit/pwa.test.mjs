// Installable app and offline support (#9): manifests, the generated service
// worker's file list, request routing and cache isolation between production
// and staging (which share one origin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildSite, manifestFor, precacheList } from '../../scripts/lib/build.mjs';
import { isIos } from '../../src/js/pwa.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tmp = () => mkdtempSync(join(tmpdir(), 'gta6-pwa-'));
const ORIGIN = 'https://gta6.example';

const builds = {};
function built(env) {
  if (builds[env]) return builds[env];
  const out = join(tmp(), env);
  const version = { production: '0.2.0', staging: '0.2.0-staging', dev: 'dev' }[env];
  buildSite({ src: join(root, 'src'), out, env, version, build: '0123456789ab' });
  const sw = readFileSync(join(out, 'sw.js'), 'utf8');
  const config = JSON.parse(sw.match(/^const CONFIG = (.*);$/m)[1]);
  return (builds[env] = { out, sw, config, manifest: JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8')) });
}

// Runs a built sw.js in a sandbox with fake caches. Returns its event
// listeners, route() and the cache store.
function loadWorker(sw, { scope, store = new Map(), failUrls = [] } = {}) {
  const listeners = {};
  const cacheObj = (name) => ({
    async addAll(reqs) {
      const map = store.get(name);
      for (const r of reqs) {
        if (failUrls.some((u) => r.url.endsWith(u))) throw new Error(`fetch failed: ${r.url}`);
        map.set(r.url, `body of ${r.url}`);
      }
    },
    async match(req) { return store.get(name)?.get(typeof req === 'string' ? req : req.url); },
    async keys() { return [...store.get(name).keys()]; },
    async put(req, res) { store.get(name).set(req.url, res); },
    async delete(k) { return store.get(name).delete(k); },
  });
  const caches = {
    async open(name) { if (!store.has(name)) store.set(name, new Map()); return cacheObj(name); },
    async keys() { return [...store.keys()]; },
    async has(name) { return store.has(name); },
    async delete(name) { return store.delete(name); },
  };
  const self = { registration: { scope }, location: { href: `${scope}sw.js` }, addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting() { self.skipped = true; } };
  const ctx = vm.createContext({ self, caches, URL, Request: class { constructor(url, init) { this.url = String(url); this.cache = init?.cache; } }, fetch: async () => { throw new Error('offline'); }, console });
  vm.runInContext(sw, ctx);
  const fire = async (type, extra = {}) => {
    const waits = [];
    listeners[type]({ ...extra, waitUntil: (p) => waits.push(p) });
    await Promise.all(waits);
  };
  return { route: ctx.route, listeners, fire, store, self };
}

const req = (path, { mode = 'cors', method = 'GET' } = {}) => ({ url: new URL(path, ORIGIN).href, mode, method });

test('production and staging manifests have their own id, name and icons', () => {
  const p = built('production').manifest;
  const s = built('staging').manifest;
  for (const m of [p, s]) {
    assert.equal(m.id, './');
    assert.equal(m.start_url, './');
    assert.equal(m.scope, './');
    assert.equal(m.display, 'standalone');
    assert.ok(m.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512'));
    assert.ok(m.icons.some((i) => i.sizes === '192x192'));
  }
  assert.equal(p.short_name, 'atlasVI');
  assert.match(s.name, /Staging/);
  assert.notEqual(s.short_name, p.short_name);
  // Relative ids resolve to different apps: /, /staging/.
  assert.notEqual(new URL(p.id, `${ORIGIN}/`).href, new URL(s.id, `${ORIGIN}/staging/`).href);
  assert.ok(s.icons.filter((i) => i.type === 'image/png').every((i) => i.src.startsWith('img/brand/staging/')));
  for (const [env, m] of [['production', p], ['staging', s]]) {
    for (const i of m.icons) assert.ok(existsSync(join(built(env).out, i.src)), `${env}: ${i.src}`);
  }
});

test('manifestFor leaves production names alone and renames staging', () => {
  const src = { name: 'A', short_name: 'a', icons: [{ src: 'img/brand/icon-192.png' }, { src: 'img/brand/favicon.svg' }] };
  assert.equal(manifestFor(src, 'production').name, 'A');
  const s = manifestFor(src, 'staging');
  assert.notEqual(s.name, 'A');
  assert.deepEqual(s.icons.map((i) => i.src), ['img/brand/staging/icon-192.png', 'img/brand/favicon.svg']);
});

test('staging pages use the staging touch icon and title; production ships no staging icons', () => {
  const sHtml = readFileSync(join(built('staging').out, 'index.html'), 'utf8');
  assert.match(sHtml, /href="img\/brand\/staging\/apple-touch-icon.png"/);
  assert.match(sHtml, /apple-mobile-web-app-title" content="atlasVI Stg"/);
  assert.ok(!existsSync(join(built('production').out, 'img', 'brand', 'staging')));
  assert.ok(!built('production').config.files.some((f) => f.includes('staging')));
});

test('the worker precaches the whole app but no tiles, server config or deploy check file', () => {
  for (const env of ['production', 'staging']) {
    const { out, config } = built(env);
    assert.equal(config.env, env);
    assert.match(config.rev, /^[0-9a-f]{12}$/);
    for (const f of ['index.html', 'js/main.js', 'js/pwa.js', 'js/build-info.js', 'css/app.css', 'data/catalog.json', 'manifest.webmanifest', 'changelog.json', 'vendor/leaflet/leaflet-src.esm.js']) {
      assert.ok(config.files.includes(f), `${env} precaches ${f}`);
    }
    for (const f of ['sw.js', 'version.json', '.htaccess']) assert.ok(!config.files.includes(f), `${env} skips ${f}`);
    assert.ok(!config.files.some((f) => f.startsWith('tiles/')));
    for (const f of config.files) assert.ok(existsSync(join(out, f)), `${f} exists`);
    assert.deepEqual(precacheList(out), config.files);
  }
  assert.deepEqual(built('production').config.exclude, ['/staging/']);
  assert.deepEqual(built('staging').config.exclude, []);
});

test('the cache revision follows file content and environment', () => {
  const again = join(tmp(), 'p2');
  buildSite({ src: join(root, 'src'), out: again, env: 'production', version: '0.2.0', build: '0123456789ab' });
  const rev = (out) => JSON.parse(readFileSync(join(out, 'sw.js'), 'utf8').match(/^const CONFIG = (.*);$/m)[1]).rev;
  assert.equal(rev(again), built('production').config.rev, 'identical builds share a revision');
  assert.notEqual(built('staging').config.rev, built('production').config.rev);
  const changed = join(tmp(), 'p3');
  buildSite({ src: join(root, 'src'), out: changed, env: 'production', version: '0.2.1', build: '0123456789ab' });
  assert.notEqual(rev(changed), built('production').config.rev, 'a new version is a new revision');
});

test('the production worker never handles staging requests', () => {
  const { route } = loadWorker(built('production').sw, { scope: `${ORIGIN}/` });
  assert.equal(route(req('/', { mode: 'navigate' })), 'navigate');
  assert.equal(route(req('/?utm=x', { mode: 'navigate' })), 'navigate');
  assert.equal(route(req('/index.html', { mode: 'navigate' })), 'navigate');
  assert.equal(route(req('/js/main.js')), 'shell');
  assert.equal(route(req('/data/catalog.json')), 'shell');
  for (const path of ['/staging/', '/staging/index.html', '/staging/js/main.js', '/staging/sw.js', '/staging/data/catalog.json']) {
    assert.equal(route(req(path, { mode: path.endsWith('/') || path.endsWith('.html') ? 'navigate' : 'cors' })), 'pass', path);
  }
  assert.equal(route(req('/version.json')), 'pass');
  assert.equal(route(req('/sw.js')), 'pass');
  assert.equal(route(req('/data/catalog.json', { method: 'POST' })), 'pass');
  assert.equal(route({ url: 'https://elsewhere.example/js/main.js', mode: 'cors', method: 'GET' }), 'pass');
});

test('the staging worker only handles its own folder', () => {
  const { route } = loadWorker(built('staging').sw, { scope: `${ORIGIN}/staging/` });
  assert.equal(route(req('/staging/', { mode: 'navigate' })), 'navigate');
  assert.equal(route(req('/staging/js/main.js')), 'shell');
  assert.equal(route(req('/', { mode: 'navigate' })), 'pass');
  assert.equal(route(req('/js/main.js')), 'pass');
});

test('map tiles are cached only for the build tile set', () => {
  const src = join(root, 'src');
  const { id } = JSON.parse(readFileSync(join(src, 'data', 'maps', 'leonida.json'), 'utf8')).tiles;
  // A one-tile fake set is enough to switch tile caching on.
  const tiles = tmp();
  mkdirSync(join(tiles, id, '0'), { recursive: true });
  writeFileSync(join(tiles, id, 'COMPLETE'), '');
  writeFileSync(join(tiles, id, '0', '0,0,0.jpg'), 'x');
  const out = join(tmp(), 'tiles');
  buildSite({ src, out, env: 'production', version: '0.2.0', build: '0123456789ab', tiles });
  const { route } = loadWorker(readFileSync(join(out, 'sw.js'), 'utf8'), { scope: `${ORIGIN}/` });
  assert.equal(route(req(`/tiles/${id}/0/0,0,0.jpg`, { mode: 'no-cors' })), 'tile');
  assert.equal(route(req('/tiles/some-old-set/0/0,0,0.jpg', { mode: 'no-cors' })), 'pass');
  assert.equal(route(req(`/staging/tiles/${id}/0/0,0,0.jpg`, { mode: 'no-cors' })), 'pass');
});

test('install downloads every file into a new cache, and a failed download leaves nothing behind', async () => {
  const { sw, config } = built('production');
  const ok = loadWorker(sw, { scope: `${ORIGIN}/` });
  await ok.fire('install');
  const shell = `atlasvi-production-shell-${config.rev}`;
  assert.equal(ok.store.get(shell).size, config.files.length + 1);
  assert.ok(ok.store.get(shell).has(`${ORIGIN}/`));

  const broken = loadWorker(sw, { scope: `${ORIGIN}/`, failUrls: ['data/catalog.json'] });
  await assert.rejects(broken.fire('install'));
  assert.equal(broken.store.has(shell), false, 'partial cache removed, old version keeps working');
});

test('activation cleans up only this environment\'s old caches', async () => {
  const { sw, config } = built('production');
  const store = new Map([
    ['atlasvi-production-shell-old', new Map()],
    [`atlasvi-production-shell-${config.rev}`, new Map()],
    ['atlasvi-production-tiles-old-set', new Map()],
    ['atlasvi-staging-shell-abc', new Map()],
    ['atlasvi-staging-tiles-x', new Map()],
    ['someone-else', new Map()],
  ]);
  const w = loadWorker(sw, { scope: `${ORIGIN}/`, store });
  await w.fire('activate');
  assert.deepEqual([...store.keys()].sort(), [`atlasvi-production-shell-${config.rev}`, 'atlasvi-staging-shell-abc', 'atlasvi-staging-tiles-x', 'someone-else'].sort());

  const s = built('staging');
  const store2 = new Map([['atlasvi-production-shell-x', new Map()], ['atlasvi-staging-shell-old', new Map()]]);
  await loadWorker(s.sw, { scope: `${ORIGIN}/staging/`, store: store2 }).fire('activate');
  assert.deepEqual([...store2.keys()], ['atlasvi-production-shell-x']);
});

test('a new version only takes over when the page asks', async () => {
  const w = loadWorker(built('production').sw, { scope: `${ORIGIN}/` });
  assert.equal(w.self.skipped, undefined);
  await w.fire('message', { data: { type: 'SKIP_WAITING' } });
  assert.equal(w.self.skipped, true);
});

test('the worker never touches localStorage', () => {
  const src = readFileSync(join(root, 'src', 'sw.js'), 'utf8');
  assert.doesNotMatch(src, /localStorage|indexedDB/);
});

test('iOS detection covers iPhone, iPad and iPadOS desktop mode', () => {
  assert.equal(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), true);
  assert.equal(isIos('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)', 5), true);
  assert.equal(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 5), true);
  assert.equal(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', 0), false);
  assert.equal(isIos('Mozilla/5.0 (Linux; Android 15) Chrome', 5), false);
});
