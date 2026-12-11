# Map coordinate coverage audit (#60)

Audit date: 11 Dec 2026, against `staging` at `29cc89e` (all nine collections, including Unique Playlists after #33).

Regenerate the coverage table at any time with `node tools/map-coverage.mjs`. `tests/unit/map-coverage.test.mjs` fails if coverage drops below the numbers here, if a position has no licensed source, or if a published position is marked exact or checked in-game.

## Result

| Collection | Audit (10 Dec) | After PR #64 | After second pass | Items with a marker |
|---|---:|---:|---:|---:|
| Randy's Wish List | 20/82 (24%) | 27/82 | 29/82 (35%) | 13 → 16 of 22 |
| Wyman's Classic Cars | 6/15 (40%) | 7/15 | 10/15 (67%) | 4 of 5 |
| Kenton's Treasures | 0/41 | 0/41 | 17/41 (41%) | 0 → 17 of 41 |
| Underwater Discoveries | 0/33 | 0/33 | 4/33 (12%) | 0 → 4 of 33 |
| Luxury Watches | 3/35 (9%) | 5/35 | 10/35 (29%) | 3 → 10 of 34 |
| Magazines, Books & Comics | 22/70 (31%) | 32/70 | 32/70 (46%) | 17 → 20 of 27 |
| Book Swaps | 0/7 | 1/7 | 5/7 (71%) | 0 → 5 of 7 |
| Style Magazines | 7/28 (25%) | 11/28 | 17/28 (61%) | 7 → 17 of 28 |
| Unique Playlists | 2/5 (40%) | 2/5 | 2/5 (40%) | 2 of 2 |
| **All** | **60/316 (19%)** | **85/316 (27%)** | **126/316 (40%)** | 46 → 95 of 199 |

"Locations" are catalog spawns (primary, alternate and required spots). No IDs were added, removed or renamed, so saved progress and backups are unaffected. Every new position is `landmark` or `area` precision, so the app shows it as approximate, and stays `verifiedInGame: false`. Of the 126 positions, 76 are `landmark` and 50 are `area`.

### Second pass (revised method, 11 Dec)

Mike asked us to derive our own positions from evidence where no licensed dataset exists. Two kinds were added:

1. **Street and nearby-place anchors (21 locations, source GTADB, including BURG Facility 3 below).** The guides name a street, a cul-de-sac or a place the spot is opposite or next to. The marker sits on a GTADB landmark on that street, as `area`. Examples: three spots on Dolphin Dr, Key Lento; two on Mamey Cir, Waning Sands; the Neptune Cir villas on Vespucci Island (north and south ends); Old Fort Rd north of the Grassrivers Visitor Center for Wyman's Riata. Uncertainty is the length of the street section, typically 50–300 m.
2. **Derived from directions on the base map (20 locations at 4 sites, source `atlasvi-derived`).** Where guides agree on a direction from a feature we can identify on the GTADB base map, we read the point off the map with `tools/map-crop.py` (renders tiles with a metre grid). These are `area` and the marker's label repeats the directions.

| Site | Position (x, y) | Evidence | Uncertainty |
|---|---|---|---|
| Urca de Cinco Torres (6 treasures + discovery) | −2600, −6750 | KeenGamer: just east of the small hooked island off south-east Key Lento, a short swim from Lujuriosa; Gfinity: off the Key Lento coast, near Lujuriosa. Hooked island identified at about (−2800, −6760). | ~300 m |
| Nuestra Señora Lujuriosa (6 + discovery) | −2900, −6920 | KeenGamer: south-west of the hooked island, between it and the longer island to the south (about −2900, −7100); Gfinity: south of Key Lento near Cinco Torres. | ~300 m |
| Belpoint Strait (5 treasures) | −8000, −1000 | KeenGamer: off the southern tip of Belpoint (lighthouse L1067 at −7977, −501), west of Bobcat Bight (L3443 at −7240, −1322). | ~500 m |
| Bobcat Key Carcass (discovery) | −5950, −2700 | Gfinity and our hint: directly south of the Bobcat Key airstrip (visible at about −6000, −2400), north-west of Watson Bay. | ~300 m |
| BURG Facility 3 (discovery) | GTADB L3434 | Off the west coast at Wild Hog Point (two guides); marker on the point itself. | ~500 m |

Rejected in this pass, because the anchor is too large or ambiguous to place within a few hundred metres: the other Key Lento wrecks ("south/east of Key Lento" covers 15 km of coast), BURG 1, 2, 4 and 5, Coral Farm, Wrecked Galleon and the jets (anchored only on Mile Zero Air Station, Little Hardin Island or Key Lento), Selfie Circle, Trolley Car Reefs, Underwater Hotel and the Kraken Sculpture (no distance offshore), Capri Sound Carcass (GTADB's "Capri Sound" label disagrees with the guides' "east of southern Belpoint"), Wyman's prison farmhouse and Moreau bridge (several candidate buildings and crossings on the map), Wyman's Key Lento stilt house (only one guide gives a mappable anchor), and the Sweetbay Inn Banshee spot (the inn is not on GTADB; the street corner alone was too weak).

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

- **Remaining dive sites (24 treasures, 29 discoveries)**: guides only give a direction from Key Lento, Mile Zero Air Station or the open sea. Their in-game map screenshots and walkthrough videos would pin them down, but this environment's network policy blocks the image hosts (powerpyx.com, the Gfinity CDN) and video sites, so we could not view them. Allowing those hosts in the project's cloud environment, or a screenshot of Kenton's search circles from Mike's own game, would unblock most of them. GTABase was not used as a source.
- **Driveways, mansions and street spawns** (most remaining Randy and Wyman spots, watches in houses, book swaps at street corners): GTADB has no named landmark, or only unnamed "?" buildings that can't be tied to the guide description.
- **Named places missing from GTADB**: Kingpin Bowling, Casa Guardia, Saber Shipping, Leonida Carrier Warehouse, Kamar Devon Community Center, Augie's Accounting, Ron Stop'n'Snack, Quick Buck, Xero Food Mart, Decor Plaza, Lot6, Drip Drops, Aunt Zola's Soul Food, Twa Ponya Tattoo, Dalton Island Club and others. Re-run the candidate review when GTADB adds them.
- **Discrepancies**: GTABase marker counts were not compared with our item counts because the map could not be read. Catalog counts are unchanged.

## Next steps

1. Allow guide image hosts (e.g. www.powerpyx.com) in the cloud environment, then derive the remaining dive sites from their map screenshots with `tools/map-crop.py`. Alternatively ask GTABase for written permission to reuse its GTA VI collectible coordinates with credit. If granted, calibrate and import as described above, starting with Kenton's dive sites and underwater discoveries.
2. Re-run the GTADB review after each GTADB data update.
3. Positions checked in-game can be recorded as `precision: "exact"` with their own source.
