# Unique Playlists: provenance (revision 1, 10 Dec 2026)

Issue #26. Data: `src/data/collections/unique-playlists.json`. Tests: `tests/unit/unique-playlists.test.mjs`, `tests/e2e/55-unique-playlists.e2e.mjs`.

Nothing in this collection has been checked in-game. Every location is "reported", and the total is `reported`, not `confirmed`.

## What guides agree on

- There are **2 playlists**, both needed for 100% completion. The game tracks them under Progress › Collections › Exploration › Unique Playlists.
- You unlock them by scanning posters or flyers with the **WAiNK** phone app. Either protagonist can scan them, in any order. This confirms the earlier "two playlists" claim and that posters are the unlock method.
- **The Sniper of La Perle** (On Demand, hosted by Kodak Black) needs **all four** flyers: Aunt Zola's Soul Food, Twa Ponya Tattoo and Drip Drops in La Perle, plus Jack of Hearts in Crosstown. It is modelled with `locationRule: "all"`, so each flyer gets its own tick. The game shows N / 4 but not which flyers you have.
- **The Vault Radio** (radio station, hosted by DJ Pretzel) needs one poster at The Vault nightclub in Downtown.

## Restrictions

- The Jack of Hearts flyer can't be reached until **Chapter 3** (PC Gamer, KeenGamer). This is recorded as `availability.fromChapter: 3` on the location and on the playlist.
- **Missability is unknown.** No guide says either playlist can be missed, and none says they can't, so it is not set to `no`.
- **Gone Fishing:** gta.wiki says the playlists unlock from the Gone Fishing mission on. No other guide mentions this, so it is only noted in the collection's availability note, not used as a requirement.

## Conflicts

- **Vault poster count:** most guides describe one poster, making five scans in total. GTABoss lists three posters inside the club, any one of which works, which makes seven. Dexerto's summary also says seven. Either way the station is unlocked with one scan, and the extra posters are recorded as an item-level conflict.
- **Jack of Hearts:** guides call it a recording studio or club. GTADB tags the same named place on Miramar Dr, Crosstown, as a strip club. The name, street and district all match.

## Map positions

Markers are placed only at GTADB landmarks (CC BY 4.0, `github.com/rolux/gtadb.org` at `12a297d7fabe`, `map/data/6/landmarks.json`) whose name matches the business the guides give. They mark the building, not the poster (`precision: "landmark"`).

| Location | GTADB | Marker |
|---|---|---|
| Jack of Hearts | L172 "Jack of Hearts, Miramar Dr, Crosstown, Vice City" | yes |
| The Vault | L556 "The Vault, Downtown, Vice City" | yes |
| Aunt Zola's Soul Food | no entry by that name | no |
| Twa Ponya Tattoo | no exact match. L2398 "Oma Ponya Tattoo-…" has a different name, so it is not used | no |
| Drip Drops | no entry by that name | no |

The same entries exist on GTADB's `main` branch as of 10 Dec 2026.

## Sources (retrieved 10 Dec 2026)

PC Gamer, PowerPyx, KeenGamer, finalboss.io, Kotaku, gta.wiki (CC BY-NC-SA 3.0: facts only, no text reused), GTABoss, RankedBoost and All Things How, with full links in the collection's `sources`. MIXED News was read but not cited, because it repeats PC Gamer's route and says it didn't test it. Hints are written in our own words, and no guide text or screenshots are reused.

Source IDs are catalog-wide, so this collection uses its own IDs where another collection already cites a different page from the same publisher: `keengamer-playlists`, `finalboss-playlists`, `gtawiki-playlists` and `gtaboss-playlists`. `gtadb-landmarks` is shared with Randy's Wish List and is identical there.
