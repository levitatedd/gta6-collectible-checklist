// atlasVI service worker (#9). Classic script; scripts/build.mjs replaces the
// CONFIG line with this build's environment, revision and file list.
//
// Rules:
// - One cache per build ("atlasvi-<env>-shell-<rev>"), filled completely before
//   this worker installs. Every app file is served from that one cache, so
//   an open page never mixes files from two versions. If any download fails
//   the install fails and the previous version keeps working.
// - A new version waits until the page asks it to take over (the "Update
//   ready" banner), then the page reloads once.
// - Production and staging share an origin. This worker only touches requests
//   inside its own folder, the production worker ignores everything under
//   /staging/, and cache cleanup only deletes this environment's caches.
// - Map tiles are cached as they are viewed (CC BY 4.0, self-hosted), up to
//   CONFIG.maxTiles. There is no bulk map download.
// - Saved progress (browser storage) is never read or changed here.
const CONFIG = { env: 'dev', rev: 'dev', files: [], tiles: null, exclude: [], maxTiles: 3000 };

const PREFIX = `atlasvi-${CONFIG.env}-`;
const SHELL = `${PREFIX}shell-${CONFIG.rev}`;
const TILES = CONFIG.tiles ? `${PREFIX}tiles-${CONFIG.tiles.id}` : null;

const scope = () => new URL(self.registration ? self.registration.scope : self.location.href);

// What to do with a request: 'navigate' (the app page), 'shell' (a
// precached file), 'tile', or 'pass' (let the browser handle it).
function route(request, base = scope()) {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== base.origin) return 'pass';
  if (!url.pathname.startsWith(base.pathname)) return 'pass';
  // Never handle another environment that lives inside this scope (/staging/).
  if (CONFIG.exclude.some((p) => url.pathname.startsWith(p))) return 'pass';
  const rel = url.pathname.slice(base.pathname.length);
  if (request.mode === 'navigate') return rel === '' || rel === 'index.html' ? 'navigate' : 'pass';
  if (TILES && rel.startsWith(`tiles/${CONFIG.tiles.id}/`)) return 'tile';
  if (CONFIG.files.includes(rel)) return 'shell';
  return 'pass';
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const base = scope();
    const cache = await caches.open(SHELL);
    try {
      // cache: 'reload' skips the HTTP cache so every file comes from this deploy.
      await cache.addAll(['', ...CONFIG.files].map((f) => new Request(new URL(f, base), { cache: 'reload' })));
    } catch (e) {
      // Interrupted or failed download: drop the partial copy and stay on the old version.
      await caches.delete(SHELL);
      throw e;
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Only this environment's old caches. Another environment's caches and
    // all saved progress are left alone.
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && name !== SHELL && name !== TILES) await caches.delete(name);
    }
  })());
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'SKIP_WAITING') self.skipWaiting();
  else if (type === 'GET_INFO') {
    event.waitUntil((async () => {
      const tiles = TILES && (await caches.has(TILES)) ? (await (await caches.open(TILES)).keys()).length : 0;
      event.source?.postMessage({ type: 'INFO', env: CONFIG.env, rev: CONFIG.rev, tiles, maxTiles: CONFIG.maxTiles });
    })());
  } else if (type === 'CLEAR_TILES' && TILES) {
    event.waitUntil(caches.delete(TILES).then(() => event.source?.postMessage({ type: 'TILES_CLEARED' })));
  }
});

self.addEventListener('fetch', (event) => {
  const kind = route(event.request);
  if (kind === 'pass') return;
  event.respondWith(kind === 'tile' ? tile(event) : fromShell(event.request, kind === 'navigate'));
});

async function fromShell(request, navigate) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(navigate ? new URL('', scope()).href : request, { ignoreSearch: navigate });
  // A missing file means the cache was cleared by the browser: fall back to the network.
  return hit || fetch(request);
}

let puts = 0;
async function tile(event) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(event.request);
  if (hit) return hit;
  const res = await fetch(event.request);
  if (res.ok) {
    event.waitUntil(cache.put(event.request, res.clone()).then(() => (++puts % 50 === 0 ? trim(cache) : null)));
  }
  return res;
}

// Oldest first: cache.keys() keeps insertion order.
async function trim(cache) {
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - CONFIG.maxTiles))) await cache.delete(k);
}
