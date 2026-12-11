# Luxury Watches provenance (revision 1, 10 Dec 2026)

Issue #25. Data: `src/data/collections/luxury-watches.json`, generated once by `tools/luxury-watches-source.py <gtadb landmarks.json>`. From now on, edit the JSON directly.

## What the guides agree on (reported, not checked in-game)

- **34 watches.** Beebom, Stealthy Gaming, The Games Wiki, GamertagMythras, GamesFuze and Sortiraparis all say 34, and the in-game counter is reported to read x/34. `total.status` is `reported`.
- **Tracking:** Progress › Collections › Exploration › Discovered Styles, shared with magazine styles (70 of 79 styles count for 100%). Watches aren't named there; found ones appear in the wardrobe under Accessories.
- **Rewards:** 10 watches unlock the Move Time Forward cheat and 20 unlock Pause Time of Day; cheats need an ending and disable saving. No reward for all 34 and no trophy reported.
- **Owner:** each watch is reported as Jason's or Lucia's and has to be picked up by that character (`item.character`).
- **Brands:** Crowex (13), B&G (12), Novak Laurent (9).

## How they're obtained (`acquisition.method`, groups)

| Group | Method | Count |
|---|---|---|
| In homes and buildings | `pickup` (18), `other` (1: Domestobot) | 19 |
| In safes | `safe` | 5 |
| Gang hideouts | `operation` (Key Valuables in Illegal Operations) | 8 |
| Encounters | `encounter` | 2 |

Availability is only set where a source states it: Kingpin Bowling (chapter 2; the operation stays available if you leave the watch), the Millport container (Cut-Off Tool, reported chapter 3), the VR gamer's house (the resident must be home), and the Naked Gene night encounter, which is `missable: permanent` because the wrong answer gives no watch (Stealthy Gaming, GamertagMythras). Nothing defaults to `no`.

## Conflicts recorded

- Count: NiaDB shows 40 cards (apparent colour variants) and Dexerto's page description says 33.
- VR gamer's house: Key Lento near the marina (Beebom) or Reservoir St, Ambrosia (The Games Wiki). Its finish and owner are also disputed. Both spots are kept with no marker, and `character` is `null`.
- Octane 'Elite' 'Bobby Ambrose': worn by Jason (Beebom) or Lucia only (Sortiraparis), so `character` is `null`.
- Dalton Island watch: a plain pickup, or the morning barking-dog event (PowerPyx, GamertagMythras), and Ashore vs Ashore Chrono.
- Capsized yacht: Belpoint or off Capri. Domestobot: Level-Headed Machining or an NW 17th St storage unit. Casa Guardia: balcony table or safe.
- Single-source nicknames ('Crystal Meth', 'Charlie') are left out of names.

## Not part of the 34

Store-bought watches (Takio, Triple Chronograph and so on), the Ultimate Edition watch, Halifax's watch in a chapter 3 story mission, and the jewellery store robbery.

## Map positions

Markers only where the guides name a building that is a GTADB landmark (CC BY 4.0, commit `12a297d7fabe`, same as the base map). The markers sit on the building, labelled approximate:

| Watch | Landmark | GTADB id |
|---|---|---|
| Submerge 'Ratface' | Luxx Artemis Heights, Ocean Beach | L118 |
| Haute Grandeur (Platinum & Lacquered Green) | Condatis, Ocean Beach | L121 |
| Ambassador 'Breakfast' | Marbelle Hotel, Crosstown | L1690 |

GTADB's "Farmacia, Little Cuba" (L3078) may be the "Farmacia Tu Salud" the guides name, but that isn't confirmed, so the watch there has no marker. The other 31 watches have text directions only.

## Sources

Beebom, Stealthy Gaming, The Games Wiki (CC BY-NC-SA 4.0; facts only, no text reused, and the site says it uses AI-assisted drafting), GamertagMythras, PowerPyx (29 of 34 when retrieved), NiaDB (list membership; asks for a credit link), GamesFuze, Sortiraparis and GTADB. GTABase and games.gg blocked automated access and are not cited. Hints are written in our own words.
