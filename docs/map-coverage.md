# Map coordinate coverage audit (#60)

Audit date: 11 Dec 2026, against `staging` at `29cc89e` (all nine collections, including Unique Playlists after #33).

Regenerate the table at any time with `node tools/map-coverage.mjs`. `tests/unit/map-coverage.test.mjs` fails if coverage drops below the numbers here, if a position has no licensed source, or if a published position is marked exact or checked in-game.

## Result

| Collection | Before | After | Items with a marker (before → after) | Added |
|---|---:|---:|---:|---|
| Randy's Wish List | 20/82 (24%) | 27/82 (33%) | 13 → 16 of 22 | 3 landmark, 4 area |
| Wyman's Classic Cars | 6/15 (40%) | 7/15 (47%) | 4 → 4 of 5 | 1 area |
| Kenton's Treasures | 0/41 | 0/41 | 0 of 41 | none (blocked, see below) |
| Underwater Discoveries | 0/33 | 0/33 | 0 of 33 | none (blocked, see below) |
| Luxury Watches | 3/35 (9%) | 5/35 (14%) | 3 → 5 of 34 | 2 landmark |
| Magazines, Books & Comics | 22/70 (31%) | 32/70 (46%) | 17 → 20 of 27 | 7 landmark, 3 area |
| Book Swaps | 0/7 | 1/7 (14%) | 0 → 1 of 7 | 1 landmark |
| Style Magazines | 7/28 (25%) | 11/28 (39%) | 7 → 11 of 28 | 3 landmark, 1 area |
| Unique Playlists | 2/5 (40%) | 2/5 (40%) | 2 of 2 | none found |
| **All** | **60/316 (19%)** | **85/316 (27%)** | 46 → 59 of 199 | 16 landmark, 9 area |

"Locations" are catalog spawns (primary, alternate and required spots). No IDs were added, removed or renamed, so saved progress and backups are unaffected. Every new position is labelled "At landmark" or "Approximate" in the app and stays `verifiedInGame: false`.

## Sources and permissions

| Source | Has collectible positions? | Licence / terms | Decision |
|---|---|---|---|
| **GTADB** landmarks (github.com/rolux/gtadb.org, `map/data/6/landmarks.json`) | No collectibles; 6,242 named places (5,900+ positioned) | CC BY 4.0 (`LICENSE-DATA`), credit "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org" | **Used.** Same `leonida-m` system as our tiles, so no transform. New matches from commit `0c55afbca06c`. |
| **GTABase** map (gtabase.com/gta-6/map) | Yes: Kenton's treasures, Wyman wrecks, underwater discoveries and more | No licence or reuse terms published; the map page refused automated access. Default copyright applies. | **Not used.** Needs written permission from GTABase. Coordinate system also unknown (could not be inspected). |
| GTABoss (gtaboss.gg) | Collectible pages | Terms allow personal, non-commercial use and forbid copying the site's data in bulk | Not used. |
| MeowDB/NiaDB, PowerPyx, KeenGamer, Push Square and other guides already cited | Prose and screenshots, some maps | Proprietary | Text descriptions already used for hints in our own words; positions not copied. |
| GTA6Maps open dataset (github.com/duanhesen/gta6-leonida-map-data) | No collectibles; 798 landmark/business pins (ids derived from GTADB) | CC BY 4.0 | Nothing GTADB doesn't already give us. |
| GTA6SafeCode (via Leonida Atlas) | Safe codes only | CC BY 4.0 | Not relevant to our collections. |
| Open-source trackers on GitHub (leonida-labs/leonida-tracker, Bigo47025/gta6-collectibles-tracker, BasilMelepat/GTA6-Guide and others) | None for our collections, or approximate pixel pins on a Rockstar map capture | Code licences (MIT) do not cover data copied from guides | Not used. |

## Coordinate system

GTADB landmarks are game-world metres with the same origin and axes as our `leonida-m` system and GTADB tiles (see [map.md](map.md)), so they are copied without transformation, rounded to 0.1 m. No other licensed source with collectible positions exists, so no calibration against a second system was needed. If GTABase permission is granted, its coordinates must be calibrated first: fit a transform from at least 8 control points spread across the map (GTADB landmarks that GTABase also marks), report the residual error, and reject the import if the error is more than a few metres.

GTADB moved one landmark already in use between the pinned and current commits: Jack of Hearts (L172) by 5.4 m. That is within landmark precision, so the existing value is kept.

## Matching rules

Candidates came from matching every unmapped location's place name and hint against GTADB landmark names (`tools/gtadb-landmark-matches.mjs` records the reviewed list). Each was checked by hand:

- **landmark**: the guides put the item at or directly beside a named GTADB place in the same district (e.g. Wasteland Off-Road, Luxx Artemis Heights).
- **area**: the guides give directions from that landmark ("house west of Righto Cash & Carry", "dock building near the tiki bar"). The marker is near, not on, the spot.
- **Rejected**: same name in a different district (Pollo Diablo is in Waning Sands, not Millport; Mrs B's is in Ocean Beach, not Southside), generic GTADB names ("Mural", "Warehouse", "Parking Garage", "Food Mart") where the match can't be confirmed, and every offshore site described only as "west of" or "south of" a landmark, because the distance is unknown and could be kilometres.

## Unresolved

- **Kenton's Treasures (41) and Underwater Discoveries (33)**: all dive sites and wrecks are offshore with no GTADB landmark. The only positions found are on GTABase (and other proprietary maps). These stay without markers until GTABase (or another source) grants reuse, or someone records positions in-game.
- **Driveways, mansions and street spawns** (most remaining Randy and Wyman spots, watches in houses, book swaps at street corners): GTADB has no named landmark, or only unnamed "?" buildings that can't be tied to the guide description.
- **Named places missing from GTADB**: Kingpin Bowling, Casa Guardia, Saber Shipping, Leonida Carrier Warehouse, Kamar Devon Community Center, Augie's Accounting, Ron Stop'n'Snack, Quick Buck, Xero Food Mart, Decor Plaza, Lot6, Drip Drops, Aunt Zola's Soul Food, Twa Ponya Tattoo, Dalton Island Club and others. Re-run the candidate review when GTADB adds them.
- **Discrepancies**: GTABase marker counts were not compared with our item counts because the map could not be read. Catalog counts are unchanged.

## Next steps

1. Ask GTABase for written permission to reuse its GTA VI collectible coordinates with credit. If granted, calibrate and import as described above, starting with Kenton's dive sites and underwater discoveries.
2. Re-run the GTADB review after each GTADB data update.
3. Positions checked in-game can be recorded as `precision: "exact"` with their own source.
