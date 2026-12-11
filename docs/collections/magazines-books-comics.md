# Reading collections: provenance (#27)

Three collections, revision 1 (10 Dec 2026). Nothing here has been checked in-game. All hints are our own words; no guide prose or screenshots are copied.

| Collection | File | Items | Locations | Map markers |
|---|---|---|---|---|
| Magazines, Books & Comics | `src/data/collections/magazines-books-comics.json` | 27 titles | 70 copies | 22 |
| Book Swaps | `src/data/collections/book-swaps.json` | 7 | 7 | 0 |
| Style Magazines | `src/data/collections/style-magazines.json` | 28 | 28 | 7 |

Generated once by `tools/magazines-books-comics-source.mjs` (kept for provenance). Edit the JSON directly from now on and bump `revision`.

## What the game tracks

The in-game Collections › Exploration menu has separate counters, and shows counts only (not which ones you've done), so per-item tracking is the point of these lists.

- **Magazines, Books & Comics: 27 titles.** A title counts once. Most titles have several copies around the map and reading any one is enough, so titles are items and copies are locations (`locationRule: any`). PowerPyx, gta.wiki, GTABoss, NiaDB, The Droid Guy and Final Boss agree on 27. PowerPyx is the only guide that places all 27; its spot is each title's primary copy.
- **Book Swaps: 7.** Little libraries, each holding one "Pick Your Path" book by H. C. Griggs. Take the book out, read or skip, put it back; putting it back completes it. No book of your own is needed (Hold To Reset). games.gg, Hold To Reset, PowerPyx, gta.wiki and Final Boss agree on all seven.
- **100% completion: 30 of the 34** titles and swaps combined (games.gg, Hold To Reset, GTABoss, The Droid Guy). This is the `reading-100` goal in `catalog.json`.
- **Discovered Styles** is a different counter. Style magazines are scanned with the WAiNK phone app and unlock salon styles; they are not part of the 27.

Unlock: gta.wiki says the reading categories open after the mission "Gone Fishing". Single source, so it's worded as "one guide says".

## Types

gta.wiki gives 11 magazines, 12 books and 4 comics, which are the collection's groups. Subtitles (e.g. "Paging Dr. Placebo!", "A Liberty City Memoir") come from gta.wiki, NiaDB and The Droid Guy.

## Story copies and missables (for #29)

Several copies sit in story places and are only reachable while the story gives access:

| Place | Titles | Window | `missable` on the copy |
|---|---|---|---|
| Jason's House, Key Lento | Ashes of Glory, Lethal By Design, Orca, Body Copy, Off the Hook | Chapter 1 only | `permanent` (several guides: gone after Chapter 1) |
| Starlet Motel | Help Me Help You Help Me, Children of Wizard Wang | Chapter 2, before check-out | `unknown` (one guide says the motel can be revisited) |
| Bayside apartment | Passion B.C., Two Pricks in the Bush | until the end of Chapter 3 | `permanent` |
| Ajax Gym trauma room | Remote Strike | from Chapter 4 (Lucia) | `unknown` |
| Pegassi Residences penthouse | Lights, Camera, Affirmative Action | Chapter 5 | `unknown` |

PowerPyx says every title can still be found elsewhere after the story, and every title here has an open-world primary copy. So **titles are not missable** (`availability.missable: "no"` on each item); only those copies are. The Missables tracker should show these as "read it now or find another copy later", not as lost collectibles.

Style magazine "Lilac-Brown 90s Beachy Waves" (Starlet Motel) is `temporary`: easy to miss in Chapter 2, can be collected later (KeenGamer).

## Conflicts

- **Foiled**: Eager Beaver Express (PowerPyx, gta.wiki), a Belville garage (Final Boss), a fishing compound by Gullet Marsh (The Droid Guy, citing another guide), Belville Police Station (GTABoss).
- **The Cowboy's Prayer Is to Die Young**: Jacob's Tavern, Millport (PowerPyx), a building north of Taco Bomb in Moreau (Final Boss), Grayson Motel reception (The Droid Guy).
- Extra copies from GTABoss are place names only and single-source; they show as "1 guide".
- Some pages give larger totals (Dexerto: 48) by counting copies or other printed items (brochures, logbooks, scrapbooks). Those aren't in the 27 and aren't listed.
- Book swap titles: gta.wiki spells two differently ("Thighlander: Tale of a True Scotsman", "Loud Clap of Night"); we use the majority spelling and note it.
- Style magazines: one guide says Jason has 7 hair and 6 beard styles, but the names suggest 6 hair and 7 beard.

## Not included yet

- **Tattoo magazines**: Push Square lists 17, Dexerto 12, and we couldn't read full locations. Left out until a follow-up issue settles them. The Style Magazines total (28) is therefore not the game's Discovered Styles total (KeenGamer: 79, 70 needed for 100%, single source), and the collection says so.
- Exact positions. No guide gives coordinates we can use.

## Map markers

Only where a cited spot names a place that matches exactly one GTADB landmark (CC BY 4.0, github.com/rolux/gtadb.org at `12a297d7fabe`, `map/data/6/landmarks.json`). `precision: landmark`: the marker is on the building or business, the item is nearby. Landmarks used: Jason's House (L266), 247 Supermarket Key Lento (L341), Eager Beaver Express (L91), Jacob's Tavern Bar (L3398), Jack of Hearts (L172), Ajax Gym (L1869), Starlet Motel (L304), Alpha Gas Station (L308), Euroform Automotive (L1369), Zekes Gadgets (L5102), Billie's Key Lento Gift Shop (L1186), Stockyard Speedshop (L2402), Mariana's Cafeteria (L5100), Peewees Belville (L3873), Plaza Island Motel (L3587), Easy Inn Motel (L309), Albany Hotel (L13), Annabelle Hotel (L123), The Rusty Anchor (L325).

No match, so no marker: Ron Stop'n'Snack, Xero Food Mart, Chicky's Tiki Bar, Dr Froogal, the 247 in Hamlet, Farmer Scrumpy's orchard (GTADB only has the petting zoo), the Millport logging camp, every book swap corner, and most residential spots.

## Sources (all retrieved 10 Dec 2026)

PowerPyx (titles; book swaps), gta.wiki (titles; book swaps), Final Boss, The Droid Guy, GTABoss, NiaDB (asks for a credit link), games.gg, Hold To Reset, Push Square and KeenGamer (style magazines), GTADB landmarks (CC BY 4.0). Source IDs carry a suffix (`-reading`, `-swaps`, `-styles`) so they never clash with another collection's source from the same publisher.
