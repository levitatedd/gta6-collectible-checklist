# Map coordinate coverage audit (#60)

Audit date: 11 Dec 2026, against `staging` at `29cc89e`; third pass on `c88ed4f` (all nine collections, including Unique Playlists after #33).

Regenerate the coverage table at any time with `node tools/map-coverage.mjs`. `tests/unit/map-coverage.test.mjs` fails if coverage drops below the numbers here, if a position has no licensed source, or if a published position is marked exact or checked in-game.

## Result

| Collection | Audit (10 Dec) | After PR #64 | After second pass | After third pass (PowerPyx screenshots) | Items with a marker |
|---|---:|---:|---:|---:|---:|
| Randy's Wish List | 20/82 (24%) | 27/82 | 29/82 | 37/82 (45%) | 13 → 19 of 22 |
| Wyman's Classic Cars | 6/15 (40%) | 7/15 | 10/15 | 15/15 (100%) | 4 of 5 (the fifth item has no scan location) |
| Kenton's Treasures | 0/41 | 0/41 | 17/41 | 41/41 (100%) | 0 → 41 of 41 |
| Underwater Discoveries | 0/33 | 0/33 | 4/33 | 33/33 (100%) | 0 → 33 of 33 |
| Luxury Watches | 3/35 (9%) | 5/35 | 10/35 | 21/35 (60%) | 3 → 21 of 34 |
| Magazines, Books & Comics | 22/70 (31%) | 32/70 | 32/70 | 47/70 (67%) | 17 → 27 of 27 |
| Book Swaps | 0/7 | 1/7 | 5/7 | 7/7 (100%) | 0 → 7 of 7 |
| Style Magazines | 7/28 (25%) | 11/28 | 17/28 | 27/28 (96%) | 7 → 27 of 28 |
| Unique Playlists | 2/5 (40%) | 2/5 | 2/5 | 2/5 (40%) | 2 of 2 |
| **All** | **60/316 (19%)** | **85/316 (27%)** | **126/316 (40%)** | **230/316 (73%)** | 46 → 181 of 199 |

"Locations" are catalog spawns (primary, alternate and required spots). No IDs were added, removed or renamed, so saved progress and backups are unaffected. Every new position is `landmark` or `area` precision, so the app shows it as approximate, and stays `verifiedInGame: false`. Of the 230 positions, 76 are `landmark` and 154 are `area`.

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

Rejected in the second pass (most later resolved by the third pass below), because the anchor is too large or ambiguous to place within a few hundred metres: the other Key Lento wrecks ("south/east of Key Lento" covers 15 km of coast), BURG 1, 2, 4 and 5, Coral Farm, Wrecked Galleon and the jets (anchored only on Mile Zero Air Station, Little Hardin Island or Key Lento), Selfie Circle, Trolley Car Reefs, Underwater Hotel and the Kraken Sculpture (no distance offshore), Capri Sound Carcass (GTADB's "Capri Sound" label disagrees with the guides' "east of southern Belpoint"), Wyman's prison farmhouse and Moreau bridge (several candidate buildings and crossings on the map), Wyman's Key Lento stilt house (only one guide gives a mappable anchor), and the Sweetbay Inn Banshee spot (the inn is not on GTADB; the street corner alone was too weak).

### Third pass: PowerPyx map screenshots (11 Dec)

Once `powerpyx.com` was reachable, we used the in-game pause-map screenshots in PowerPyx's guides. Each overview shot shows the game's map with the cursor on the collectible (the cursor is always at the screen centre). `tools/map-register.py` finds where the shot sits on the GTADB base map by matching land/water shapes at several scales (score 0–1), and reports the leonida-m point under the cursor. We store only that computed point; no screenshots, guide text or third-party coordinates are copied, and the guides are cited per location (`coords.sourceRef`). `tools/screenshot-matches.mjs` lists every match with its guide image and applies it; `tests/unit/map-coverage.test.mjs` checks they are applied as listed.

- **Checks.** Matches scoring below about 0.75 were rejected (mostly close-up shots of city blocks or open water, which have too little coastline). Every accepted match was checked by eye with `--overlay` (GTADB edges drawn over the shot) and against the GTADB landmark names nearest the point: e.g. the Unique Playlists overview shots landed 10 m from GTADB's Jack of Hearts and 66 m from The Vault, Jacob's Tavern 11 m away, the Southwind Tiki Bar 18 m, and the "NW 26th St" street label in the shot matched the catalog's "Small house on NW 26th Street". Re-running the same shot gives the same point within about 20 m.
- **Uncertainty.** All are `area`. Dive sites: about ±50 m (the icon sits under the cursor). Land collectibles from the overview shot only: about ±150 m, because the game's cursor snaps to an icon from a short distance away. Land collectibles also matched on a close-up shot (fourth pass below): about ±25 m. The marker label says which.
- **Dive sites (74 locations).** All 33 underwater discoveries and all 7 Kenton sets. Treasures share their site's position (PowerPyx's treasure close-ups are open water with nothing to match). This replaces the four direction-based dive-site positions from the second pass (they were 70–450 m off) and the BURG Facility 3 marker on Wild Hog Point (the wreck is about 2 km offshore, west of the point).
- **Land (60 locations).** 8 Randy cars, Wyman's remaining 5 scans, 11 watches, 15 reading locations (three magazines share 247 Hamlet, two share Xero Food Mart Southside), both remaining book swaps and 10 style magazines. Each was matched to a catalog location by the guide's description and region, then checked against the catalog hint (for example both Coconut Cove Ct watches and the Coconut Cove style sit within 160 m of each other).
- **Not used.** Close-up shots that did not match; PowerPyx locations that disagree with the catalog location (Randy's Bayside dealership and Southside showroom spots for cars whose catalog spawns are elsewhere; the "Help Me Help You Help Me" Belville house vs our Foiled garage; Jacob's Tavern vs our Moreau Taco Bomb spot; Lucia's "Sunset Beach" style, which landed off Kelly County rather than Key Lento); and the three Unique Playlists flyers, whose PowerPyx shots are all close-ups.

### Fourth pass: close-up shots (11 Dec)

PowerPyx pairs most overview shots with a close-up of the same spot at about 0.19 m per pixel. Coastlines are rarely visible at that zoom, so `tools/map-register.py --near=X,Y` matches three colour masks instead (water, parks and highways) against GTADB's zoom-5 tiles, within 350 m of the overview position, over a range of scales with a finer second pass.

- 48 close-ups were tried. 31 matched (score 0.82–0.99, all at 0.18–0.19 m/px, the game's closest map zoom) and were checked by eye with blended overlays. Those positions now say "about ±25 m".
- 3 were rejected: two matched at an implausible scale (Terminal E and Kamar Devon watches) and one scored 0.26 (the Ocean Beach apartment). 14 had no water, park or highway in view, so there was nothing to match. These keep their overview position.
- How far the close-up moved each position: median 13 m, 25 of 31 within 20 m, largest 132 m (the Capri hotel parking for the Gauntlet Hellfire, where the cursor snapped to a nearby icon). That is why overview-only land positions are now labelled ±150 m rather than ±100 m.
- No new locations were added in this pass: the 86 unmapped spots have no PowerPyx map shots at all (Randy's reported alternates, random encounters, alternate stores), or only close-ups with no overview to start from.

## Sources and permissions

| Source | Has collectible positions? | Licence / terms | Decision |
|---|---|---|---|
| **GTADB** landmarks (github.com/rolux/gtadb.org, `map/data/6/landmarks.json`) | No collectibles; 6,242 named places (5,900+ positioned) | CC BY 4.0 (`LICENSE-DATA`), credit "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org" | **Used.** Same `leonida-m` system as our tiles, so no transform. New matches from commit `0c55afbca06c`. |
| **GTABase** map (gtabase.com/gta-6/map) | Yes: Kenton's treasures, Wyman wrecks, underwater discoveries and more | No licence or reuse terms published; the map page refused automated access. Default copyright applies. | **Not used.** Needs written permission from GTABase. Coordinate system also unknown (could not be inspected). |
| GTABoss (gtaboss.gg) | Collectible pages | Terms allow personal, non-commercial use and forbid copying the site's data in bulk | Not used. |
| MeowDB/NiaDB, PowerPyx, KeenGamer, Push Square and other guides already cited | Prose and screenshots, some maps | Proprietary | Text descriptions used for hints in our own words. PowerPyx's map screenshots were viewed to compute our own positions (third pass); no screenshot, text or coordinate is copied or redistributed. |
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

86 locations still have no position:

- **Randy's Wish List (45):** mostly the "reported" alternate spawns (driveways in Capri, Starfish Island garages, car meets, roadside spots) that no guide shows on a map. PowerPyx shows one reliable spot per car, and those are now mapped where they match a catalog location.
- **Luxury Watches (14):** PowerPyx's overview shots for these did not match (close-ups), or the catalog spot is a random encounter (night stranger, VR gamer's house).
- **Magazines, Books & Comics (23):** alternate stores and "reported in this area" spots that PowerPyx does not cover.
- **Unique Playlists (3):** the La Perle flyers (Aunt Zola's, Twa Ponya Tattoo, Drip Drops); PowerPyx only shows close-ups, and GTADB doesn't name the shops.
- **Style Magazines (1):** Sunset Blush (Key Lento); PowerPyx's matching shot disagrees with the catalog.
- **Discrepancies**: GTABase marker counts were not compared with our item counts. Catalog counts are unchanged.

## Next steps

1. The remaining spots need new evidence: other guides' map screenshots (run `tools/map-register.py` on them the same way), or in-game checks from Mike recorded as `exact`. A close-up with no overview could be matched with a larger `--near` window centred on the catalog's district.
2. Re-run the GTADB review after each GTADB data update.
3. Positions checked in-game can be recorded as `precision: "exact"` with their own source.
