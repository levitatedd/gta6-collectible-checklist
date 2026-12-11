# Collection contract

How every collectible collection plugs into the app. A new collection is data plus tests: Home, Checklist, the detail sheet, the map, progress, reset and backup all work from the catalog. Read this together with [catalog.md](catalog.md) (base format, IDs, coordinates) and [map.md](map.md) (projection and tiles).

If a collection needs something this contract can't express, ask the integration lead for a contract change instead of adding collection-specific code. The shared vocabulary lives in `src/js/catalog/types.js`.

## Files a collection owns

Each collection workstream owns only these paths, so parallel branches don't conflict:

| Path | What |
|---|---|
| `src/data/collections/<collection-id>.json` | The collection (format below). One file per collection. |
| `tools/catalog-ids/<collection-id>.json` | Its ID registry. Written by `node tools/register-ids.mjs`; never edit by hand. |
| `tools/<collection-id>-*.{mjs,py}` | Optional generator or research helpers. |
| `tests/unit/<collection-id>.test.mjs` | Data tests: counts, required fields, anything the research established. |
| `tests/e2e/5x-<collection-id>.e2e.mjs` | Browser checks at 402px and desktop, with screenshots named `<collection-id>-*.png`. Pick an unused number from 50 to 79. |
| `docs/collections/<collection-id>.md` | Provenance: sources, conflicts, what is confirmed or unknown, and why. |
| `docs/screenshots/<collection-id>-*.png` | Screenshots for the PR. |

Shared files a collection may touch with a **one-line** change only:

- `src/data/catalog.json`: append `{ "id": "<collection-id>", "file": "collections/<collection-id>.json" }` to `collections`, plus any `goals` entry (below). The lead resolves merge conflicts here.
- `src/data/places.json`: add non-collectible map places (below). Create the file and set `"places": "places.json"` in `catalog.json` if it doesn't exist yet.

Everything else in `src/js`, `src/css`, `tests/e2e/run.mjs`, `tests/fixtures` and the docs outside your own is lead-owned. The one exception is the backup workstream (#7), which owns `src/js/views/backup.js` and may add backup-specific methods to `src/js/progress.js`.

## Source IDs

Source IDs are catalog-wide: the same `id` must always mean the same URL, in every collection and in `places.json`. Validation rejects an ID reused with a different URL. Reusing a source with the same ID and URL is fine and encouraged, and Settings lists it once. If you cite a different page from a publisher another collection already uses, give it a new ID, e.g. `pushsquare-watches`.

## Collection fields

Required fields are listed in [catalog.md](catalog.md). These are the optional fields every collection can use:

| Field | Meaning |
|---|---|
| `icon` | Item and marker icon: `car`, `watch`, `music`, `book`, `treasure`, `dive`, `poster` or `target` (default). |
| `kicker` | Small label above the collection title, e.g. "Vehicle collection". Defaults to "Collection". |
| `mapAction` | Retired by #65 and ignored by the app. Still accepted (at most 24 characters) so existing files validate. The map button wording now comes from each location's `coords.precision` (see UI conventions). |
| `locationNoun` | What a location is called: `{ "one": "spot", "many": "spots" }` by default. Use "scan", "poster", "site" and so on. |
| `completion` | Already required. The verbs are per collection: `{ "label": "Unlocked", "action": "Mark unlocked", "undoAction": "Mark not unlocked" }`, "Read", "Scanned" and so on. |
| `total` | Already required. `status: "reported"` is always shown as unconfirmed, and if `count` differs from the number of items, both are shown. |
| `availability` | Chapter, edition and unlock metadata for the whole collection (shape below). A non-empty `editions` makes the collection edition-exclusive: Settings then offers "Hide edition-exclusive collections". |
| `stages` | Sub-steps every item goes through, e.g. `[{ "id": "fee-paid", "label": "Fee paid" }, { "id": "collected", "label": "Collected" }]`. Stage IDs are permanent and registered as `<collection-id>::<stage-id>`. |
| `groups` | Already supported: sets, subcategories and chapters. Group by what players look for. |

## Item fields

| Field | Meaning |
|---|---|
| `subtitle` | Small line above the name (maker, author, set). `manufacturer` still works for vehicles. |
| `acquisition` | How it's obtained: `{ "method", "text", "requires"?, "sources" }`. `method` is one of `pickup`, `vehicle`, `scan`, `delivery`, `swap`, `safe`, `operation`, `reward`, `purchase`, `encounter`, `mission`, `other`. `text` is our own words. `requires` lists prerequisites as text (tools, missions, equipment). |
| `availability` | Item-level window (shape below). Use it for chapter gates and missables. |
| `character` | `jason`, `lucia`, `either` or `null`, when only one protagonist can get it. |
| `stages` | Subset of the collection's stage IDs that apply to this item. Omit it to use all of them. |
| `locationRule` | `any` (default): finding any one location is enough. One location is `primary`, the rest `alternate`. `all`: every location is a required step, as with "all four flyers unlock the playlist". Every location then has `kind: "required"` and gets its own tick. |
| `related` | Cross-references: item IDs, collection IDs or `<collection-id>/<group-id>`. For example, link a discovery to the treasure set it belongs to. These are informational and never change counts. |
| `conflicts` | Item-level source disagreements, shown as "Guides disagree: …". Location-level conflicts stay on the location. |

### Availability shape (collection, item or location)

```json
{ "fromChapter": 3, "untilChapter": null, "missable": "temporary",
  "editions": ["…exact edition name from a source…"], "requires": ["Finish the mission that unlocks the scanner"],
  "note": "Comes back after the story ends.", "sources": ["src-id"] }
```

- `fromChapter` and `untilChapter` are chapter numbers or `null` for unknown or open-ended. Use numbers only. Chapter titles can be spoilers, so the Missables view (#29) owns any names.
- `missable`: `permanent` (lost for this playthrough), `temporary` (unavailable for a while, comes back), `no`, or `unknown`. Use `unknown` whenever sources don't settle it. Never default to `no`.
- `sources` is required: availability claims are claims.
- On a location, `availability` is a per-spot window (e.g. a book only on a shelf in chapter 4).

## Locations (spawns)

Base fields are in [catalog.md](catalog.md). These are added:

- `kind`: `primary` or `alternate` (rule `any`), or `required` (rule `all`).
- `tags`: optional list from `underwater`, `interior`, `rooftop`, `offshore`. `underwater` gets its own marker style and wording.
- `availability`: optional per-location window (above).
- `sameAs`: the ID of a location in another collection at the same physical spot (e.g. a wreck that is both a discovery and a treasure site). Each collection still counts its own item once. `sameAs` documents the overlap so it is not mistaken for two places.
- `coords: null` is a first-class case. The sheet says "No map position yet", the map lists the item under "no map position yet", and the hint and area carry the guidance. A whole collection without markers is fine. Never place a marker without a sourced position.

## Places that aren't collectibles

`src/data/places.json` holds map-only places such as shops and services:

```json
{ "sources": [ …optional extra sources… ],
  "places": [ { "id": "kentons-shop", "kind": "service", "name": "…", "area": "…", "region": null,
    "hint": "Sell treasures here.", "collections": ["kentons-treasures"], "sources": ["<source id>"],
    "coords": { …same shape as a location's coords, or null… } } ] }
```

`kind` is `service` or `poi`. Sources can be defined in this file or in a related collection. Place IDs are permanent and registered in `tools/catalog-ids/places.json`. On the map they have their own marker shape, a "Not a collectible" label and a "Places" filter chip.

## Goals across collections

For targets that span collections, such as "30 of 34 reading items count for 100%" or "Discovered Styles", add a goal to `catalog.json`:

```json
"goals": [ { "id": "reading-100", "title": "Reading for 100%", "members": ["magazines-books-comics", "book-swaps/swaps"],
  "required": 30, "status": "reported", "note": "Our words on what counts.", "sources": ["magazines-books-comics/<source id>"] } ]
```

`members` are item IDs, collection IDs or `<collection-id>/<group-id>`. They are deduplicated. Set `"unit": "groups"` to count whole sets instead of items, e.g. "5 of 7 treasure sets": then every member must be a `<collection-id>/<group-id>`, and a set counts once all its items are done. `required` is a number or `null` (all members). `status` works like `total.status`. Home shows goals under the collections, with "Reported" when the goal isn't confirmed.

## Progress contract

- There is one record for every collection: `gta6cc.<env>.progress` = `{ schema: 1, items: { "<key>": { done: true, at } }, updatedAt }`. Never store progress anywhere else.
- Keys are catalog IDs:
  - item ID: completion. This is the only key that counts towards totals.
  - location ID: the tick for a required location (rule `all`).
  - `<item-id>::<stage-id>`: a stage tick.
- Sub-steps never complete an item automatically. The player marks completion with one tap, as with every other item.
- Resetting a collection clears all of its keys (`progressKeys(collection)` in `types.js`).
- Backup and restore (#7): `progress.exportRecord()` returns a copy of the whole record, including IDs the current catalog doesn't know. `progress.replaceAll(record)` migrates and swaps it in atomically with one change event, and refuses unreadable or newer-schema records without changing anything. Settings renders `renderBackup({ catalog, progress })` from `src/js/views/backup.js` under "Backup and restore". Return `null` to hide the section.

## UI conventions (handled by shared code)

- Each location with a position gets one prominent teal map button (48px tall), worded the same in every collection and derived only from `coords.precision` (#65):
  - `exact` → **Show Location On Map**
  - `landmark`, `area`, or anything else → **Show Approx. Location On Map** (unknown precision is treated as approximate)
  - `coords: null` → no button, just "No map position yet".
  No extra precision sentence sits beside the button, and the sheet doesn't repeat "Not yet checked in-game" on every spot; `verifiedInGame` stays in the data. So set `precision` honestly: `exact` only for the spot itself, never just because a landmark is named. Don't add other map links.
- The map card shows a short "Exact location" or "Approx. location" badge (tooltip gives the reason).
- The map focuses the chosen marker. When you arrive from inside the app, the card's **Back** returns to the details.
- Sources: guide names and links live under Settings › Sources (#23), not in detail sheets. Sheets keep the confidence signal (number of guides, "Not yet checked in-game", conflicts).
- Spoilers: `spoiler: true` items stay hidden until revealed. Keep hints spoiler-safe. #6 adds finer controls.

## Checks for a collection PR

1. `node tools/register-ids.mjs`, then `npm run lint`, `npm test`, `npm run build` and `NODE_PATH=$(npm root -g) npm run e2e`.
2. Unit test the research claims you rely on: the item count, every item cited, locations with coords having a stated `coords.source`, and `total.status` not being `confirmed` unless it was checked in-game.
3. An e2e file that opens the collection at 402px and 1280px, opens a sheet, marks an item done and undoes it, and screenshots both widths.
4. PR into `staging` from `feature/<issue>-<slug>`, titled for users. The body has `Refs #N. Part of #1.`, **What changed**, **Checks**, **How to test**, and screenshots. Keep `status: in progress` on the issue until the PR is ready with green Checks, then `status: in review`.
