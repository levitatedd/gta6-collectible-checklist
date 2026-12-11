# Kenton's Treasures and Underwater Discoveries: provenance (#28)

Two collections share this research:

- `src/data/collections/kentons-treasures.json`: 41 treasure pieces in 7 sets (one group per set).
- `src/data/collections/underwater-discoveries.json`: 33 underwater sites in 5 groups.

Both were generated once by `tools/kentons-treasures-source.py` (revision 1, 10–11 Dec 2026). Edit the JSON directly from now on. IDs are permanent (see [catalog.md](../catalog.md)).

## How the two collections fit together

The game tracks these separately, so the app does too. **Visiting** a site registers the Underwater Discovery. **Recovering** a piece counts towards Kenton's set. Five wrecks are in both collections:

- Each treasure location at one of those wrecks has `sameAs` pointing at the discovery's site, and each treasure item has `related` set to the discovery item.
- Each Kenton wreck discovery has `related: ["kentons-treasures/<set>"]`.
- Nothing counts twice: a treasure counts only in Kenton's Treasures, a site only in Underwater Discoveries.
- Bobcat Dive Site and Belpoint Strait are open-water treasure sets with no discovery. Nuestra Señora del Ocio (the Island Dreams wreck, 10 gold doubloons) is a discovery, not a set.

## Sources (all retrieved 10 Dec 2026)

| ID | Used for |
|---|---|
| `keengamer-kenton` (KeenGamer) | All 7 sets with every piece, site directions, equipment, Ocio not a set. |
| `powerpyx-kenton` (PowerPyx) | All 7 sets with every piece (agrees with KeenGamer on all 41 names), unlock order, not missable. |
| `gtaboss` (GTA Boss) | The 7 dive sites; pieces for Noche and Ética Laxa. |
| `niadb-kenton` (NiaDB) | Wreck list and piece counts. Asks for a credit link. |
| `finalboss` (FinalBoss) | Unlock steps, equipment, sites stay available after the story. |
| `playerone` (Player.One) | Belpoint/Bobcat aren't discoveries; Ocio registers during Island Dreams; how the metal detector behaves. |
| `gfinity` (Gfinity) | All 33 discoveries with a short location for each. |
| `powerpyx-underwater` (PowerPyx) | All 33 discoveries by county; where progress shows in-game. |
| `gamingnet` (Gaming.net) | All 33 discoveries by county (same grouping as PowerPyx). |

Hints are our own words, written from the guides' directions. No guide prose, maps or screenshots were copied.

## Confirmed, reported, unknown

- Nothing is checked in-game yet. Every location has `verifiedInGame: false`, and both totals are `reported`.
- **Counts:** 41 pieces (KeenGamer and PowerPyx agree on every name); 33 discoveries (three guides agree on every name).
- **100% completion:** guides report that 5 of 7 sets and all 33 discoveries count. This is stated in the totals' notes. The catalog's goals can't express "5 of 7 sets" yet because goals count items, not groups, so there's no goal entry.
- **Unlock:** Chapter 1, Jason's mission Island Dreams. Sets 1–2 are marked first, sets 3–5 after those are handed in, and sets 6–7 in Chapter 3 (PowerPyx). Item `availability` records this with `missable: "no"` (PowerPyx and FinalBoss say the sites stay available after the story). Discovery missability is `unknown`: no guide addresses it.
- **Payouts:** KeenGamer alone reports $200 per piece. That's recorded as a conflict and not shown as fact.

## Map positions

No dive site has a map marker. GTADB's landmark data (`map/data/6/landmarks.json`, pinned commit `12a297d7`, and current main as of 10 Dec 2026) has no positioned entry for any of the 33 sites. Kraken Sculpture and Trolley Car Reefs are listed there, but with empty coordinates. Every location therefore has `coords: null` and the `underwater` and `offshore` tags, and the area and hint carry the guidance.

The only cited position is Kenton's shop, *Island Dreams Boat Charters, Key Lento* (GTADB L4394, x −2005.8, y −5709.9). It goes into `src/data/places.json` as a non-collectible place once the lead adds that file to staging.

## Conflicts recorded in the data

- County: Selfie Circle, Trolley Car Reefs and Underwater Hotel (Gfinity vs PowerPyx/Gaming.net). These sites have `region: null` and a location-level conflict.
- Whether Ocio is one of Kenton's sets (NiaDB vs KeenGamer/PowerPyx).
- PowerPyx's set guide says all 7 sets are discoveries; its own list of 33 contradicts that.
