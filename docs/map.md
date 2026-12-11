# Interactive map

The Map tab (`src/js/views/map.js`) uses [Leaflet](https://leafletjs.com/) 1.9.4 (BSD-2-Clause, vendored in `src/vendor/leaflet/` with its licence) with a custom `CRS.Simple`. It loads only when the tab opens.

## Base map: GTADB tiles (decision 10 Dec 2026)

- **Source:** the `day` tile set from [github.com/rolux/gtadb.org](https://github.com/rolux/gtadb.org) (`maps/tiles/6/day`), pinned to commit `12a297d7fabe492437eb124c4fb9388a9ca7b432` in `src/data/maps/leonida.json`.
- **Licence:** GTADB publishes its data and image files under CC BY 4.0 (`LICENSE-DATA`; preferred credit "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org") and asks users to self-host the files rather than load them from gtadb.org. We self-host them on DreamHost, and the map shows the credit in its attribution control.
- **Underlying rights:** the tile artwork appears to trace Rockstar's in-game map, and GTADB's script builds it with an `--official` flag. GTADB can license only its own contribution, so the attribution also credits Rockstar Games. Mike chose to use these tiles knowing this. Lostgamer was used for UX ideas only; none of its assets or data are used.
- **Size:** zoom levels 0–5 only: 7,840 JPEG tiles, about 26 MB. Level 5 is 1 px per metre; the map overzooms to level 7. Level 6 (23,182 tiles, about 60 MB) is left out for now and could be added later for sharper close-ups.
- **Fetching:** `node scripts/fetch-map-tiles.mjs` sparse-fetches just those folders at the pinned commit into `.cache/tiles/` (a few seconds). `node scripts/build.mjs --tiles .cache/tiles` copies them to `tiles/gtadb-day-12a297d7/` in the build. CI caches them. Builds without `--tiles` show the markers on a plain grid with a notice and make no tile requests.
- **Deploy:** tiles upload in a separate lftp pass that compares sizes only (the folder name pins the content), and `tiles/.htaccess` marks them immutable for a year.

To update the tiles, change the commit and tile `id` in `leonida.json` (a new folder, so caches can't mix versions), check the bounds test, and re-check a few markers visually.

## Coordinates and calibration

- Catalog coordinates use the `leonida-m` system: GTADB game-world metres, with `x` growing east and `y` growing north. The origin is GTADB's map centre, and the world spans ±16384 m.
- Leaflet `latLng` = `[y, x]`. The CRS transformation is `pixel = 2^zoom × (x/32 + 512, −y/32 + 512)`, which is exactly GTADB's own renderer (`zeroX = zeroY = 16384`, `mapW = 32768`, 1024 px at zoom 0). `tests/unit/map.test.mjs` checks the two formulas agree.
- Bounds are the extent of the tile set at zoom 5 (x tiles 17–83, y tiles 17–103), shrunk by 1 m so Leaflet never requests a missing tile. A test checks this at every native zoom.
- The map is kept separate from the catalog: tiles have their own revision (`tiles.id`), and markers come only from catalog spawns with sourced `coords`.

## Markers

- One marker per catalog spawn with coordinates. Several spawns of one car share its single completion state. Main spots are large sunset pins, alternates are smaller outlined pins, and delivered spots are teal with a check, so state is shown by shape and icon as well as colour.
- Current positions are GTADB **landmark** positions (the business the guides name), labelled "At landmark" in the app. They are not exact parking spots. When a spot is checked in-game, record `precision: "exact"` with its own source.
- Spots without coordinates get no marker. The List panel names the cars with no position.
- Controls: pinch, drag and wheel zoom, 44px +/− buttons, Hide delivered and Services toggles (Services shows non-collectible supporting locations such as Wyman's scrapyard and Kenton's shop with their related collection; saved under the `places` map preference), an All collections chip that sits first and never scrolls away, a filter chip per collection, the List panel (an accessible fallback that keyboard users can also use), Enter or Space on a focused marker, and `#/map?spot=<spawn id>` deep links (used by "Show landmark on map" in a car's details).

## Known limits

- 230 of 316 catalog locations have a position (73%): GTADB landmarks (`landmark` at the named place, `area` for a street or nearby place) plus `area` positions we derived ourselves (source `atlasvi-derived`), mostly by matching PowerPyx's in-game map screenshots to the base map (`tools/map-register.py`). Every dive site is mapped. See [map-coverage.md](map-coverage.md) for the per-collection audit and `node tools/map-coverage.mjs` for current numbers.
- Tile coverage and accuracy are GTADB's. Report problems upstream.
