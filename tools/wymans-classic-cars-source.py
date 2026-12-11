# One-off authoring helper kept for provenance: generates
# src/data/collections/wymans-classic-cars.json from the notes below.
# Every line is our own summary of what the cited sources report (retrieved
# 2026-12-10). Nothing here is checked in-game yet. Edit the JSON directly
# from now on; IDs are permanent (see docs/catalog.md).
#   python3 tools/wymans-classic-cars-source.py <path to GTADB landmarks.json>
import json, sys

GTADB_COMMIT = '12a297d7fabe492437eb124c4fb9388a9ca7b432'
# Path to map/data/6/landmarks.json from github.com/rolux/gtadb.org at GTADB_COMMIT.
LANDMARKS = json.load(open(sys.argv[1]))
BY_NAME = {}
for lid, row in LANDMARKS.items():
    BY_NAME.setdefault(row[0], []).append((lid, row))

def landmark(name, precision='landmark'):
    # Entries without a position (GTADB lists some interiors twice) can't be markers.
    found = [e for e in BY_NAME.get(name, []) if len(e[1][1]) == 2]
    assert found and len(found) == 1, f'landmark {name!r} must match exactly one GTADB entry, got {len(found or [])}'
    lid, row = found[0]
    x, y = row[1]
    return {'system': 'leonida-m', 'x': round(x, 1), 'y': round(y, 1), 'precision': precision,
            'landmark': name, 'source': 'gtadb-landmarks', 'sourceRef': lid}

RD = '2026-12-10'
SOURCES = [
    {'id': 'rockstar-editions', 'publisher': 'Rockstar Games Support', 'title': 'Grand Theft Auto VI Platforms, Editions, and Versions',
     'url': 'https://support.rockstargames.com/articles/4QfG4FmZCf5W1gS8jy4UVT/', 'retrieved': RD,
     'note': 'Official. Lists the Classic Car Collection and the \'67 Vapid Dominator Buggy as Ultimate Edition content. Does not name Wyman.'},
    {'id': 'pushsquare-wyman', 'publisher': 'Push Square', 'title': "GTA 6: Wyman's classic car locations",
     'url': 'https://pushsquare.com/guides/gta-6-wymans-classic-car-locations', 'retrieved': RD},
    {'id': 'vgc-wyman', 'publisher': 'VGC', 'title': 'GTA 6: Full Find Cars for Wyman mission walkthrough',
     'url': 'https://www.videogameschronicle.com/guide/gta-6-find-cars-wyman-mission-walkthrough/', 'retrieved': RD,
     'note': 'Does not mention the edition restriction.'},
    {'id': 'gamesradar-wyman', 'publisher': 'GamesRadar+', 'title': "GTA 6 Wyman's cars",
     'url': 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-wymans-cars/', 'retrieved': RD,
     'note': 'Cars, edition and process only; no wreck locations.'},
    {'id': 'gtawiki', 'publisher': 'GTA Wiki', 'title': "Wyman's Cars",
     'url': 'https://gta.wiki/w/Wyman_Car_Collection', 'retrieved': RD,
     'note': 'Community wiki; names the manufacturers and years.'},
    {'id': 'gameshedge', 'publisher': 'GamesHedge', 'title': "GTA 6 Wyman's car scans guide",
     'url': 'https://www.gameshedge.com/gta-6-wymans-cars-scans-guide/', 'retrieved': RD},
    {'id': 'gamesfuze', 'publisher': 'GamesFuze', 'title': 'GTA 6: All classic vehicle parts for Wyman locations',
     'url': 'https://gamesfuze.com/locations/gta-6-all-classic-vehicle-parts-for-wyman-locations/', 'retrieved': RD},
    {'id': 'metaforge', 'publisher': 'MetaForge', 'title': "GTA 6 Wyman's cars: classic car locations",
     'url': 'https://metaforge.app/gta-6/gta-6-wymans-cars-classic-car-locations', 'retrieved': RD},
    {'id': 'droidguy', 'publisher': 'The Droid Guy', 'title': "GTA 6 Wyman's Classic Cars: all 5 cars and scrap locations",
     'url': 'https://thedroidguy.com/gta-6-wymans-classic-cars-locations-1303879', 'retrieved': RD,
     'note': 'Compares Push Square with PowerPyx; PowerPyx itself was not read directly.'},
    {'id': 'gtadb-landmarks', 'publisher': 'GTADB', 'title': 'GTA VI Landmarks Data (CC BY 4.0)', 'url': 'https://map.gtadb.org',
     'retrieved': RD, 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
     'note': f'Marker positions for named landmarks, from github.com/rolux/gtadb.org at {GTADB_COMMIT[:12]} (map/data/6/landmarks.json). Positions are the landmark, not the wreck.'},
]

PS, V, GR, GW, GH, GF, MF, DG = 'pushsquare-wyman', 'vgc-wyman', 'gamesradar-wyman', 'gtawiki', 'gameshedge', 'gamesfuze', 'metaforge', 'droidguy'
LOC = [PS, GW, GH, GF, MF, DG]          # guides that give every wreck location
LOC_V = LOC + [V]
KC, MC, VC = 'Kelly County', 'Mariana County', 'Vice City'

CUT_OFF = {'fromChapter': 3, 'untilChapter': None, 'missable': 'unknown',
           'requires': ['The Cut-Off Tool from the Chapter 3 story mission "Meet the Heders"'],
           'note': 'The container stays shut until you have the tool.', 'sources': [GF, MF, DG]}

def wreck(iid, key, place, area, region, hint, srcs, conditions=(), coords=None, conflicts=None, availability=None):
    s = {'id': f'{iid}--{key}', 'kind': 'required', 'place': place, 'area': area, 'region': region, 'hint': hint,
         'conditions': list(conditions), 'sources': srcs, 'verifiedInGame': False, 'coords': coords}
    if conflicts: s['conflicts'] = conflicts
    if availability: s['availability'] = availability
    return s

def car(key, name, maker, year, n, list_sources, spawns, acq, notes=(), requires=(), conflicts=None, stages=None):
    iid = f'wcc-{key}'
    item = {'id': iid, 'name': name, 'manufacturer': maker, 'spoiler': False, 'sources': list_sources, 'notes': list(notes),
            'acquisition': {'method': acq[0], 'text': acq[1], 'sources': acq[2]}}
    if requires: item['acquisition']['requires'] = list(requires)
    if conflicts: item['conflicts'] = conflicts
    if stages: item['stages'] = stages
    item['locationRule'] = 'all' if spawns else 'any'
    if not spawns: del item['locationRule']
    item['spawns'] = [wreck(iid, *s[:6], **(s[6] if len(s) > 6 else {})) for s in spawns]
    assert len(item['spawns']) == n, (name, n)
    return item

SCAN_TEXT = 'Scan all {n} wrecks with the WAiNK phone app, in any order. Pay Wyman\'s mechanic fee when he asks for it through BuckMe, then pick up the restored car at his scrapyard.'
ORDER = 'Wyman asks for one car at a time: finish the {prev} first.'

items = [
  car('sirius-transgressor', "'67 Transgressor", 'Sirius', 1967, 3, [PS, V, GR, GW, GH, GF, MF, DG], [
    ('tanglewood-trailer-park', 'Tanglewood Ln trailer park', 'Port Gellhorn', None,
     'On a concrete pad in the middle of the trailer park, a short walk north-west of Dunk\'s trailer. Pigs wander nearby.', LOC_V,
     {'coords': landmark("Dunk's Trailer, Tanglewood Ln, Port Gellhorn")}),
    ('gellhorn-ave-garage', 'Garage behind a blue house, Gellhorn Ave', 'Port Gellhorn', None,
     'Northern Port Gellhorn: an open garage behind a blue house decorated with sunflowers.', LOC_V),
    ('south-port-gellhorn', 'Behind a hut, southern Port Gellhorn', 'Port Gellhorn', None,
     'Southern tip of town, down the dirt road past Dirt Merchants. The wreck is behind a small wooden building by the back fence.', LOC_V,
     {'conflicts': ['VGC describes this spot from Bargain World and Eager Beaver Express instead of Dirt Merchants.']}),
  ], ('scan', SCAN_TEXT.format(n='three'), [PS, V, GH, GF, DG]),
     notes=['The restored car is reported as the "Axanthic Transgressor" (one guide).']),

  car('vapid-riata', "'70 Riata", 'Vapid', 1970, 3, [PS, V, GR, GW, GH, GF, MF, DG], [
    ('key-lento-stilt-house', 'Under a stilt house, Key Lento', 'Key Lento', MC,
     'Near the police station and impound on the main road. The wreck sits under a stilt house by the water.', LOC_V,
     {'conditions': ['Police are close by.'],
      'conflicts': ['Guides use different landmarks: the Christmas house and police impound, the Key Lento mini mart, or (VGC) west of the Wonder Whale shop.']}),
    ('southwind-carport', 'Carport at the end of Cangrejo St', 'Southwind', MC,
     'Cross from Key Lento to Southwind and head for the water past the Xero station. The wreck is under a stilt house carport.', LOC_V,
     {'coords': landmark('Xero Gas Station, Southwind')}),
    ('shoeless-keys-gas-station', 'Abandoned gas station, Old Fort Rd', 'Shoeless Keys', MC,
     'Behind the old gas station building on Old Fort Rd, north of the Grassrivers cafe.', LOC_V,
     {'conditions': ['Guides warn of heavy police patrols here.'],
      'conflicts': ['GTA Wiki places it north of the Grassrivers Visitor Center; other guides say north of Grassrivers Cafe & Deli.']}),
  ], ('scan', SCAN_TEXT.format(n='three'), [PS, V, GH, GF, DG]), requires=[ORDER.format(prev="'67 Transgressor")],
     notes=['The restored car is reported as the "Survivor Riata" (one guide).']),

  car('declasse-mamba-gt', "'64 Mamba GT", 'Declasse', 1964, 4, [PS, V, GR, GW, GH, GF, MF, DG], [
    ('prison-farmhouse', 'Farmhouse garage north of the state prison', 'Gellhorn', KC,
     'Lone farmhouse on a hill north of Leonida State Prison. Open the separate garage.', LOC_V),
    ('ambrosia-alley-garage', 'Alley garage behind the Xero station', 'Ambrosia', None,
     'Walk into the alley behind the shops south of the Xero station and open the garage door about halfway along.', LOC_V,
     {'coords': landmark('Xero Gas Station, Ambrosia')}),
    ('thrillbilly-pond', 'Pond at the Thrillbilly Mud Club', 'Thrillbilly Mud Club', KC,
     'Half sunk in the small pond beside the dirt track. You can scan it from the bank.', LOC_V,
     {'coords': landmark('Thrillbilly Mud Club, Route 32, Kelly County')}),
    ('moreau-broken-bridge', 'Below the broken bridge, northern Moreau', 'Moreau', None,
     'Old road near Bonanza and Buck Creek. Climb down to the water under the collapsed wooden bridge.', LOC_V),
  ], ('scan', SCAN_TEXT.format(n='four'), [PS, V, GH, GF, DG]), requires=[ORDER.format(prev="'70 Riata")],
     notes=['The restored car is reported as the "Endurance Mamba GT" (one guide).']),

  car('reynolds-kit-car', 'Kit Car', 'Reynolds', None, 5, [PS, V, GR, GW, GH, GF, MF, DG], [
    ('willies-service-center', "Willie's Service Center, SW 7th Ave", 'Salton', VC,
     'Locked garage north of the 7th Avenue Garage. Breaking in sets off an alarm.', LOC_V),
    ('casanova-island-gate', 'Gated driveway, north Casanova Island', 'Casanova Island', None,
     'North side of the island, beside an empty plot. Push open the gate to reach the wreck.', LOC_V),
    ('wild-hog-point-container', 'Shipping container on the beach', 'Wild Hog Point', KC,
     'West of Port Gellhorn past the airstrip: a lone Scoop shipping container on the shore. Cut it open.', LOC_V,
     {'coords': landmark('Wild Hog Point, Kelly County', precision='area'), 'availability': CUT_OFF}),
    ('behind-donnies-auto-repair', "Behind Donnie's Auto Repair", 'Watson Bay', MC,
     "In the alley behind the shop, next to the Pay 'n' Spray.", LOC_V,
     {'coords': landmark("Donnie's Auto Repair, Watson Bay")}),
    ('capri-garage', 'Garage of a large house, north-west Capri', 'Capri', None,
     'Upscale street opposite a construction site. Break into the garage at the end of the driveway.', LOC_V),
  ], ('scan', SCAN_TEXT.format(n='five'), [PS, V, GH, GF, DG]),
     requires=[ORDER.format(prev="'64 Mamba GT"), 'The Cut-Off Tool for the Wild Hog Point wreck (Chapter 3 mission "Meet the Heders")'],
     notes=['The restored car is reported as the "Revival Kit Car" (one guide).']),

  car('schyster-deviant', "'72 Deviant", 'Schyster', 1972, 0, [PS, GR, GW, GH, MF, DG], [],
    ('purchase', "No wrecks. Some time after the Kit Car, Wyman calls with an offer. Pay his BuckMe request, then open the barn door at his scrapyard to get the car.", [PS, GR, GH, MF, DG]),
    requires=['Finish the Kit Car first and let some in-game time pass.'],
    conflicts=['Guides disagree on the price: $1,000 (Push Square, PowerPyx) or $1,500 (GamesRadar+, GamesHedge).'],
    notes=['Reported as the "Born Free Deviant" (two guides).']),
]

collection = {
  'schema': 1, 'id': 'wymans-classic-cars', 'revision': 1, 'updated': RD,
  'category': 'vehicles', 'title': "Wyman's Classic Cars", 'shortTitle': "Wyman's cars",
  'description': 'Classic project cars Wyman rebuilds from wrecks you scan. Each car counts once; its wreck scans, fee and pick-up are tracked as steps.',
  'kicker': 'Vehicle collection', 'icon': 'car', 'mapAction': 'Show wreck',
  'itemNoun': {'one': 'car', 'many': 'cars'}, 'locationNoun': {'one': 'wreck', 'many': 'wrecks'},
  'completion': {'label': 'Restored', 'action': 'Mark restored', 'undoAction': 'Mark not restored'},
  'stages': [{'id': 'fee-paid', 'label': 'Fee paid'}, {'id': 'collected', 'label': 'Picked up from Wyman'}],
  'total': {'count': 5, 'status': 'reported',
            'note': 'Every guide lists five cars and 15 wrecks (3 + 3 + 4 + 5, and none for the Deviant). Not yet confirmed in-game for this app.'},
  'availability': {'fromChapter': 2, 'untilChapter': None, 'missable': 'unknown', 'editions': ['Ultimate Edition'],
                   'requires': ['Meet Wyman at the Starlet Motel, finish the story mission "Thrillbillies", then collect the \'67 Vapid Dominator Buggy from his garage in Watson Bay. He then texts about the first car.'],
                   'note': 'Standard Edition players can meet Wyman but not do his cars; guides say upgrading later still lets you start. In-game progress: Exploration › Find Cars for Wyman.',
                   'sources': ['rockstar-editions', PS, GR, GW, GH, GF, MF, DG]},
  'unlock': 'Ultimate Edition only. Starts in Chapter 2 after "Thrillbillies", once you collect the Dominator Buggy from Wyman.',
  'conflicts': [
    "Scan payments differ: $50 per scan (GamesHedge) or $200 per part (GTA Wiki). Most guides give $1,500 per restored car.",
    'Whether the collection counts toward 100% completion is unconfirmed: MetaForge says it does, Push Square doesn\'t list it.',
    'One unconfirmed report (PowerPyx, via The Droid Guy) says starting the cars very late in the story, possibly Chapter 4, can block the first payment. Starting in Chapter 2 or 3 avoids the risk.',
  ],
  'sources': SOURCES,
  'items': items,
}
print(json.dumps(collection, indent=1, ensure_ascii=False))
