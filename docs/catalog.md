# Collectible catalog

The catalog is static JSON in `src/data/`, shipped with the site. Player progress lives in the browser and refers to catalog entries only by ID, so catalog updates never touch progress.

```
src/data/catalog.json                       index: schema + list of collections
src/data/collections/<collection-id>.json   one file per collection
tools/catalog-ids/<collection-id>.json      every ID ever published, per collection (not shipped)
```

Optional fields shared by all collections (stages, acquisition, availability, required locations, places, goals) and which files each collection owns are in [collections.md](collections.md).

Validation lives in `src/js/catalog/validate.js`. The browser refuses a catalog that fails it, and `npm test` runs it on the committed data.

## Adding a collection

1. Create `src/data/collections/<id>.json` in the format below and list it in `catalog.json`.
2. Run `node tools/register-ids.mjs` to register the new IDs, then `npm test`.
3. The app picks it up automatically: Home, Checklist, filters and the map are all driven by the catalog. A new category needs no code unless it needs a new completion verb or icon.

## Collection format (schema 1)

| Field | Meaning |
|---|---|
| `id` | Permanent lowercase-kebab ID, e.g. `randys-wish-list`. |
| `revision`, `updated` | Bump `revision` and set the date on every data change. |
| `category` | Free-text category used for grouping and filters (e.g. `vehicles`). |
| `title`, `shortTitle`, `description`, `itemNoun` | Display text. |
| `completion` | `label` (e.g. Delivered), `action`, `undoAction`. One completion state per item. |
| `total` | `count` + `status`: `confirmed` (checked in-game), `reported` (guides agree), `unknown` (count must be `null`). The UI never presents a `reported` total as confirmed game completion. |
| `unlock` | How the collection becomes available (optional). |
| `groups` | Optional sub-groups (`id`, `label`, `description`). |
| `sources` | Every source cited anywhere in the file: `id`, `publisher`, `title`, `url` (https), `retrieved` (date or `null` if never retrieved), optional `note`, `license`, and `credit: true` when the source asks for a visible credit (it then stays visible in Settings while the full list is collapsed). |
| `conflicts` | Known disagreements between sources, shown in the app. |
| `retired` | IDs no longer in use: `{ id, replacedBy, reason }`. `replacedBy` moves saved progress to another item. |
| `items` | The collectibles. |

Item: `id`, `name`, `manufacturer` (or `null`), `group`, `spoiler` (hidden until the player opts in), `sources` (guides listing it), `notes`, `spawns`.

Spawn: `id` (`<item-id>--<place>`), `kind` (`primary` or `alternate`, exactly one primary per item), `place`, `area`, `region` (or `null` when unknown), `hint` (our own words, concise), `conditions`, `sources`, `verifiedInGame`, `coords`, optional `conflicts`.

### IDs are permanent

Never rename, reuse or delete an ID. To drop an entry, remove it and add it to `retired` (with `replacedBy` if progress should carry over). The unit tests fail if a registered ID disappears without being retired.

### Verification levels

- `verifiedInGame: false` everywhere until someone checks the spot in the game. The app labels these spots as "reported".
- The app shows how many guides report each spawn. A spot reported by one guide only is shown as "1 guide" so it is not mistaken for a consensus.
- Hints are written independently. Guide prose and screenshots are not copied.

## Coordinates

`coords` is `null` unless a position has a stated source. Otherwise:

```json
{ "system": "leonida-m", "x": 1234.5, "y": -2345.6, "precision": "landmark",
  "landmark": "Sunrise Premium Autos, El Joven Blvd, Southside, Vice City",
  "source": "gtadb-landmarks", "sourceRef": "123456" }
```

- `leonida-m`: game-world metres as used by GTADB. `x` grows east and `y` grows north. The whole map fits within ±16384 m. See `docs/map.md` for how this maps to tiles.
- `precision`: `exact` (the car's parking spot, checked in-game), `landmark` (the named place the guides mention; the car is nearby), `area` (a rough area).
- Current Randy markers are `landmark` positions from GTADB's CC BY 4.0 landmark data (github.com/rolux/gtadb.org, `map/data/6/landmarks.json`, commit `12a297d7fabe`). They mark the business or building named by the guides, not the exact parking spot.

## Randy's Wish List provenance (revision 4, 10 Dec 2026)

- Generated once from `tools/randy-source.py`, which keeps our per-spot notes with their source IDs. From now on, edit the JSON directly.
- Sources: VGC, Push Square, games.gg, KeenGamer, Beebom, Of Zen and Computing, GTA Forever, GrandSix (locations), NiaDB and GamesRadar+ (list membership only), and GTADB (landmark positions). The IGN guide Mike supplied blocks automated access and has not been compared yet. It is listed with `retrieved: null`.
- Counts: most guides list 20 cars plus 2 final requests (22). Exceptions are recorded in the collection's `conflicts`.
- Credits required: GTADB data (CC BY 4.0) and NiaDB both ask for attribution links. The app shows them under Settings › Sources and credits.
- Revision 2 fixed the Cypher IDs: revision 1 had `rwl-bermacht-cypher` (the "Ü" was dropped). The old IDs are retired, and saved progress moves to `rwl-ubermacht-cypher` automatically. A unit test covers this migration.
- Revision 3 only adds display fields (`icon`, `kicker`, `mapAction`); no data changed.
- Revision 4 marks NiaDB with `credit: true`, so its credit link stays visible in Settings while the full source list is collapsed.
