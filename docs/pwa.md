# Installable app and offline use (#9)

atlasVI is a progressive web app: it can be installed to a home screen or desktop, opens full screen, and keeps working offline after one successful online visit. Normal browser use works the same without any of this (unsupported browsers, private modes, blocked storage).

## For players

**Install**
- **iPhone / iPad (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome, Edge, Samsung Internet):** Settings → *Install and offline* → **Install** when the browser offers it, or the browser menu → *Install app* / *Add to Home screen*.
- **Desktop (Chrome, Edge):** Settings → **Install**, or the install icon in the address bar. Firefox and desktop Safari can keep using the site in a tab (Safari 17+ on macOS also has *File → Add to Dock*).

The **Install** button only appears when the browser itself offers its install prompt; there is no imitation prompt.

**Offline**
- After the app has loaded once online, the checklists, search, filters, location guides, Missables, Settings, backup/restore and the map's markers and lists all work without a connection.
- Ticking and unticking items offline saves straight away, as online. Progress is stored only on this device and is never sent anywhere.
- An **Offline** badge shows in the header while the device has no connection.
- **Map tiles:** only areas you have viewed online are saved (up to 3,000 map pieces, about 10 MB). Other areas show the plain blue background while offline, and the map says so. Settings → *Saved map areas* shows the count and can clear them. There is no full-map download (see below).

**Updates**
- When a new version has downloaded, an **Update ready** banner offers **Reload** or **Later**. Nothing changes until you choose Reload; *Later* hides it until the next visit. Your progress is kept.
- Until you reload, the running version keeps serving every file from its own copy, so a page never mixes two versions.

## How it works

| Piece | File |
| --- | --- |
| Service worker (classic script) | `src/sw.js`; `scripts/lib/build.mjs` fills in its `CONFIG` line |
| Registration, online state, install prompt, update flow | `src/js/pwa.js` |
| Offline badge, update banner, Settings card | `src/js/ui/pwa-ui.js` |
| Manifest | `src/manifest.webmanifest`, rewritten per environment by the build |
| Icons (incl. maskable and staging) | `python3 tools/brand-assets.py` → `src/img/brand/`, `src/img/brand/staging/` |

- **One cache per build.** The build lists every shipped file except `tiles/`, `.htaccess`, `sw.js` and `version.json`, and hashes their content into a revision. The worker downloads all of them into `atlasvi-<env>-shell-<rev>` before it installs (`cache: 'reload'`, bypassing the HTTP cache). About 2 MB.
- **Failed or interrupted download:** the partial cache is deleted and the install fails; the previous version keeps running and the browser retries on the next update check.
- **Activation** happens only when the user presses Reload (`SKIP_WAITING`); there is no `clients.claim()`, so a first visit is never taken over mid-session. Old `atlasvi-<env>-*` caches are deleted on activation.
- **Update checks:** the browser's own checks on navigation, plus `registration.update()` when the app returns to the foreground (at most every 30 minutes) or comes back online. `sw.js` is served `no-cache` and registered with `updateViaCache: 'none'`.
- **Tiles:** requests for the build's tile set (`tiles/<tiles.id>/…`) are cache-first into `atlasvi-<env>-tiles-<tiles.id>`, trimmed oldest-first to 3,000 entries. A new tile set gets a new cache, and the old one is deleted on activation. GTADB tiles are CC BY 4.0 and self-hosted (see `docs/map.md`), so caching them on the device is allowed.
- **Progress** stays in `localStorage` under the existing keys (`gta6cc.<env>.progress` etc.). The worker never reads or changes it, and clearing caches never touches it. Installed apps call `navigator.storage.persist()` to ask the browser not to evict their storage.
- **Not cached:** `version.json` (deploy checks), anything outside the environment's folder, other origins, non-GET requests.

## Production and staging on one origin

Production lives at `/` and staging at `/staging/`. A worker at `/` would normally cover `/staging/` too, so:

| | Production | Staging |
| --- | --- | --- |
| Worker / scope | `/sw.js`, scope `/` | `/staging/sw.js`, scope `/staging/` |
| Manifest `id` / `start_url` / `scope` | `./` → `/` | `./` → `/staging/` |
| Name / icons | atlasVI | atlasVI Staging ("atlasVI Stg"), icons with a STAGING band |
| Caches | `atlasvi-production-*` | `atlasvi-staging-*` |
| Storage keys | `gta6cc.production.*` | `gta6cc.staging.*` |

- The production worker passes every request under `/staging/` straight to the network (`CONFIG.exclude`), and it only answers for files in its own list, so it cannot serve staging files even on a first staging visit while it still controls that page.
- Once staging's own worker is active, the browser picks it for `/staging/` pages (the longest matching scope wins). A staging page that opened under the production worker (the very first staging visit after installing production) reloads itself once onto its own worker as soon as that is active (`src/js/pwa.js`, guarded by a session flag so it can never loop). Until then the production worker only passes requests through.
- Cache cleanup only deletes caches with the worker's own `atlasvi-<env>-` prefix.
- `tests/e2e/70-pwa.e2e.mjs` checks all of this in one browser profile: separate registrations and caches, production serving nothing under `/staging/`, staging moving onto its own worker without a manual reload, each environment reopening offline from its own worker, and production progress unaffected by staging.

## Emergency rollback

- **A bad release:** deploy a fixed or reverted build as usual. Its content hash differs, so devices get the Update ready banner.
- **A broken worker:** a worker script that returns 404 makes browsers unregister it on their next check. Delete `sw.js` from the affected environment's folder over SFTP (the deploy never deletes files), or deploy a build without it. The app keeps working online without a worker. Never delete the other environment's `sw.js`.
- **One device:** Settings → *Saved map areas → Clear* empties the tile cache. Clearing the site's data in the browser removes offline copies **and progress**, so make a backup first (Settings → Backup and restore).

## Offline maps: evaluation and limits

Tile set `gtadb-day-12a297d7`, about 3.3 KB per tile:

| Zooms | Tiles | Size |
| --- | --- | --- |
| 0–2 (overview) | 141 | ~1 MB |
| 0–3 | 515 | ~3.5 MB |
| 0–4 | 2,011 | ~12 MB |
| 0–5 (everything shipped) | 7,840 | ~26 MB, plus 60 MB more if zoom 6 is added later |

A full download is deferred: 26 MB over mobile data is a lot to ask for a companion app, iOS Safari can evict storage of sites that are not installed after a few weeks without use, and most players only look at a few regions. Viewed areas are cached instead, with a bounded size. An optional "Save overview map" (zooms 0–2, about 1 MB) or per-region downloads could be added later in Settings if players ask for it.

## Testing

```sh
npm test                                     # tests/unit/pwa.test.mjs: manifests, file list, routing, cache isolation, install failure
NODE_PATH=$(npm root -g) npm run e2e -- 70-pwa   # browser flows only (Chromium)
```

The browser checks cover: worker registration, Settings status, offline reopen, offline tick/untick, search, guides and map, reconnect, saved tiles, staging/production isolation, the update banner (Later and Reload), progress through an update, old-cache cleanup and a failed update. They run in headless Chromium only. Real installs on iOS Safari and Android Chrome, the native install prompt and standalone launch need checking on devices; see the PR for what was verified.
