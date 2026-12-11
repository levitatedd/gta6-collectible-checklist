<p align="center">
  <img src="src/img/brand/logo-full-1024.webp" alt="atlasVI — Explore. Collect. Complete." width="560">
</p>

<h1 align="center">atlasVI — GTA VI Collectible Tracker</h1>

<p align="center"><strong>Explore. Collect. Complete.</strong></p>

<p align="center">Your unofficial, mobile-first completionist companion for Grand Theft Auto VI.</p>

<p align="center">
  <a href="https://gta6.mikethoene.com/">Website</a> ·
  <a href="https://gta6.mikethoene.com/staging/">Development preview</a> ·
  <a href="https://github.com/levitatedd/gta6-collectible-checklist/issues/1">Roadmap</a> ·
  <a href="https://github.com/levitatedd/gta6-collectible-checklist/issues">Feedback</a>
</p>

## Explore Leonida at your own pace

atlasVI is designed to sit beside your game, not get in the way of it. Find collectibles on an interactive map, follow concise location guides, check off what you have found and see what remains. No account is required; progress stays in your browser and survives normal website updates.

> **Map coverage is still growing.** Some collectibles have only an approximate position or no map position yet. Use the location hints until coverage improves.

## Features

- Interactive map with collectible filters, alternate locations and linked checklist progress.
- Collection checklists, progress dashboard, completionist milestones and quick navigation.
- Location hints, acquisition requirements and exact or approximate map actions where coordinates are available.
- Chapter-aware missables and spoiler controls.
- Local progress with undo, reset and backup/restore.
- Responsive interface designed for a phone while playing, with desktop support.
- Installable app that keeps working offline after the first visit, with update notices ([details](docs/pwa.md)).

### Screenshots

<p align="center">
  <img src="docs/screenshots/58-phone-402-partial.png" alt="atlasVI mobile dashboard with collection progress" width="245">
  <img src="docs/screenshots/phone-402-map-card.png" alt="Mobile interactive map and location details (earlier development build)" width="245">
</p>

## Collections

| Collection | What you track |
| --- | --- |
| Randy's Wish List | Requested vehicles and alternate spawn locations |
| Wyman's Classic Cars | Wreck scans and classic car restoration |
| Luxury Watches | Watch collectibles |
| Kenton's Treasures | Recoverable treasures |
| Underwater Discoveries | Underwater sites and discoveries |
| Unique Playlists | Unlockable music playlists |
| Magazines, Books & Comics | Reading collectibles |
| Style Magazines | Known style magazine entries |
| Book Swaps | Book exchanges |

Catalog entries and mapped locations are continually refined. Reported totals are not official game-completion totals. Some locations are approximate or have no map position yet; consult the available hints and source notes.

## Roadmap

- [Map coordinate coverage and research (#60)](https://github.com/levitatedd/gta6-collectible-checklist/issues/60) — ongoing after the initial release.
- [Installable PWA and offline support (#9)](https://github.com/levitatedd/gta6-collectible-checklist/issues/9) — first planned post-release feature.
- [Multiple playthrough profiles (#10)](https://github.com/levitatedd/gta6-collectible-checklist/issues/10).
- [Optional Google sign-in (#54)](https://github.com/levitatedd/gta6-collectible-checklist/issues/54), [cross-device sync (#55)](https://github.com/levitatedd/gta6-collectible-checklist/issues/55) and [offline reconciliation (#56)](https://github.com/levitatedd/gta6-collectible-checklist/issues/56).
- Search discoverability and community contributions.

See the [canonical backlog](https://github.com/levitatedd/gta6-collectible-checklist/issues/1) for current priorities and release status.

## Development

Lightweight static web app using native ES modules, Leaflet and browser-local storage, hosted on DreamHost.

```sh
npm ci
npm run lint
npm test
npm run build
npm run serve
```

Local development server: `http://127.0.0.1:8790/`. Browser checks: `npm run e2e` (requires Playwright; see working rules).

- [Development and contribution rules](CLAUDE.md)
- [Deployment and environment isolation](docs/deployment.md)
- [Catalog and stable IDs](docs/catalog.md)
- [Collection contract](docs/collections.md)
- [Map calibration and data provenance](docs/map.md)
- [Brand assets](docs/brand.md)

`main` is production; `staging` is integration and testing. Feature branches target staging, with production releases subject to owner approval. Production and staging share an origin but keep progress and deployment paths isolated.

## Credits and disclaimer

Map tiles and landmark data: [GTADB](https://map.gtadb.org), CC BY 4.0, as documented in the map guide. Interactive mapping: [Leaflet](https://leafletjs.com/), BSD-2-Clause. Collectible research sources and additional credits are available in the app and catalog documentation.

atlasVI is an independent, unofficial fan project and is not affiliated with, endorsed by or sponsored by Rockstar Games or Take-Two Interactive. Grand Theft Auto and related marks belong to their respective owners. The atlasVI logo is stylized branding, not a source of geographic coordinates.
