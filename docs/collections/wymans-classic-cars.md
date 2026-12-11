# Wyman's Classic Cars: provenance (revision 1, 10 Dec 2026)

Issue #24. The data is in `src/data/collections/wymans-classic-cars.json`. It was generated once by `tools/wymans-classic-cars-source.py` from GTADB's `landmarks.json` at commit `12a297d7fabe`; from now on, edit the JSON directly. Nothing has been checked in-game: every wreck has `verifiedInGame: false`, and the total is `reported`.

## What is tracked

- **5 cars, one completion state each** ("Restored"). Wreck scans and stages never add to the car count.
- **15 wreck scans** as required locations (`locationRule: "all"`): Transgressor 3, Riata 3, Mamba GT 4, Kit Car 5. The Deviant has none.
- **Two stages per car:** "Fee paid" and "Picked up from Wyman".
- **Ultimate Edition only** (`availability.editions`), from Chapter 2. Players without that edition can hide it under Settings.

## Sources

| ID | Used for |
|---|---|
| `rockstar-editions` (Rockstar Support) | Official: lists "Classic Car Collection" and the '67 Vapid Dominator Buggy as Ultimate Edition content. It does not name Wyman, so the link to Wyman comes from the guides. |
| `pushsquare-wyman`, `vgc-wyman`, `gtawiki`, `gameshedge`, `gamesfuze`, `metaforge`, `droidguy` | Wreck locations. Every wreck is listed by all seven, apart from the noted landmark differences. |
| `gamesradar-wyman` | Car list, edition and process. It gives no locations. |
| `gtawiki`, `metaforge` | Manufacturers and years (Sirius, Vapid, Declasse, Reynolds, Schyster). |
| `metaforge` (+ `gameshedge` for the Deviant) | Names of the restored variants. These are stored as notes and marked as coming from one guide. |
| `gtadb-landmarks` (CC BY 4.0) | Marker positions. |

VGC doesn't mention the edition restriction. The Droid Guy summarises PowerPyx, which we did not read directly.

## Map markers

Six of the 15 wrecks have a position, each tied to a GTADB landmark that the guides themselves name:

| Wreck | GTADB landmark | Precision |
|---|---|---|
| Transgressor, Tanglewood trailer park | L3956 Dunk's Trailer | landmark |
| Riata, Southwind carport | L4811 Xero Gas Station, Southwind | landmark |
| Mamba GT, Ambrosia alley garage | L406 Xero Gas Station, Ambrosia | landmark |
| Mamba GT, Thrillbilly pond | L512 Thrillbilly Mud Club | landmark |
| Kit Car, Wild Hog Point container | L3434 Wild Hog Point | area |
| Kit Car, behind Donnie's Auto Repair | L776 Donnie's Auto Repair | landmark |

The other nine wrecks are deliberately left without a position. Their guide landmarks are either missing from GTADB (Willie's Service Center, Grassrivers Cafe & Deli), only directional ("north of the state prison", "north of Buck Creek"), or only a street. Wyman's scrapyard (GTADB L1494, which GTADB tags as unconfirmed) is a non-collectible place in `places.json`.

## Conflicts and unknowns (shown in the app)

- Deviant price: $1,000 (Push Square, PowerPyx) or $1,500 (GamesRadar+, GamesHedge).
- Payment per scan: $50 (GamesHedge) or $200 (GTA Wiki).
- Whether the collection counts toward 100% is unconfirmed.
- Missability is `unknown`. MetaForge says nothing is missable, but one unconfirmed report says starting the cars very late (possibly Chapter 4) can block the first payment.
- The Wild Hog Point wreck needs the Cut-Off Tool from the Chapter 3 mission "Meet the Heders" (GamesFuze, MetaForge, PowerPyx). VGC calls it an angle grinder from the story.
- Some landmarks differ between guides (Key Lento, Shoeless Keys, southern Port Gellhorn). The differences are recorded on each wreck.

## Unlock

You meet Wyman at the Starlet Motel in Chapter 2. After the story mission "Thrillbillies", collect the '67 Vapid Dominator Buggy from his garage in Watson Bay. Wyman then texts about the Transgressor, and the cars follow in a fixed order. In-game progress: Exploration › Find Cars for Wyman.
