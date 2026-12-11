#!/usr/bin/env python3
"""Generates src/data/collections/luxury-watches.json (revision 1) from the
research notes below. Run once; after that, edit the JSON directly.

  python3 tools/luxury-watches-source.py /path/to/gtadb/landmarks.json

Every claim lists the guides that report it. Hints are our own words.
Markers only for spots at a named GTADB landmark (CC BY 4.0, same commit as
the base map); every other spot has coords null. See
docs/collections/luxury-watches.md.
"""
import json, re, sys
from pathlib import Path

GTADB_COMMIT = '12a297d7fabe492437eb124c4fb9388a9ca7b432'
ROOT = Path(__file__).resolve().parent.parent
LANDMARKS = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else None

def landmark(lid, name):
    assert LANDMARKS, 'pass the GTADB landmarks.json path'
    entry = LANDMARKS[lid]
    assert entry[0] == name, f'{lid} is {entry[0]!r}, expected {name!r}'
    x, y = entry[1]
    return {'system': 'leonida-m', 'x': round(x, 1), 'y': round(y, 1), 'precision': 'landmark',
            'landmark': name, 'source': 'gtadb-landmarks', 'sourceRef': lid}

ALL5 = ['beebom-watches', 'stealthy', 'thegameswiki', 'gamertag']

# (id suffix, brand, name, character, group, method, how (ours), requires, place, area, region, hint, conditions, sources, coords, extra)
W = []
def watch(slug, brand, name, character, method, how, place, area, region, hint, sources, *, requires=None,
          conditions=(), coords=None, conflicts=None, availability=None, notes=(), char_sources=None):
    W.append(dict(slug=slug, brand=brand, name=name, character=character, method=method, how=how, requires=requires,
                  place=place, area=area, region=region, hint=hint, conditions=list(conditions), sources=sources,
                  coords=coords, conflicts=conflicts, availability=availability, notes=list(notes)))

# --- Out in the open (pickups) -------------------------------------------
watch('novak-laurent-alcazar-steel-salmon', 'Novak Laurent', 'Alcazar (Steel & Opaline Salmon)', 'lucia', 'pickup',
      'On a table in an upstairs bedroom of a party house.', 'Party house, Dolphin Dr', 'Key Lento', None,
      'Yellow house. Take the outside stairs up; first bedroom on the left, by the window.',
      ALL5 + ['sortiraparis', 'powerpyx'])
watch('bg-ark-royal-ashore-chrono-platinum-blue', 'B&G', 'Ark Royal Ashore Chrono (Platinum & Blue)', 'lucia', 'pickup',
      'In an upstairs bedroom of a villa. You may need the Snap Gun to get in.', 'Villa, Ravella Dr', 'Capri', None,
      'Modern villa. Upstairs, left-hand bedroom, on the round table by the window.', ALL5 + ['powerpyx'])
watch('novak-laurent-argonaut-steel-gray', 'Novak Laurent', 'Argonaut (Steel & Gray)', 'jason', 'pickup',
      'On the bed in the master bedroom.', 'Yellow house, Clovis Way', 'Capri', None,
      'Pale yellow house in north-west Capri. Master bedroom, corner of the bed.', ALL5 + ['powerpyx'])
watch('crowex-ambassador-platinum-diamond', 'Crowex', 'Ambassador (Platinum & Diamond)', 'jason', 'pickup',
      'Upstairs in a white mansion. You may need the Snap Gun to get in.', 'Mansion, Coconut Cove Ct', 'Capri', None,
      'Upstairs, left bedroom, on the TV stand.', ALL5 + ['niadb-watches', 'powerpyx'])
watch('bg-ark-royal-ashore-white-gold-emerald', 'B&G', "Ark Royal Ashore 'Croc-O-Dial' (White Gold & Emerald Pavé)", 'lucia', 'pickup',
      'On a bedside table in a waterfront villa. You may need the Snap Gun to get in.', 'Waterfront villa, Coconut Cove Ct', 'Capri', None,
      'Upstairs bedroom, bedside table.', ALL5,
      conflicts=["Only some guides use the 'Croc-O-Dial' nickname."])
watch('crowex-ambassador-sprunk', 'Crowex', "Ambassador 'Sprunk' (White Gold & Green)", 'jason', 'pickup',
      'On a bedside table in a lakeside cabin.', 'Lakeside cabin', 'Lake Tallaloko', 'Lummox County',
      'Brown cabin west of the lake. In through the balcony; upstairs bedside table.', ALL5 + ['powerpyx'])
watch('novak-laurent-haute-grandeur-platinum-blue', 'Novak Laurent', 'Haute Grandeur (Platinum & Lacquered Blue)', 'jason', 'pickup',
      'Inside a locked container high on a stack at the port. Reaching it is a small puzzle.', 'Container yard, port', 'Millport', 'Lummox County',
      'North-east container yard. Use the vehicles there to climb the stack, then cut the yellow container open.', ALL5,
      requires=['Cut-Off Tool'],
      availability={'fromChapter': 3, 'untilChapter': None, 'missable': 'unknown',
                    'note': 'The Cut-Off Tool is reported to arrive in Chapter 3.', 'sources': ['gamertag']})
watch('bg-ark-royal-ashore-rose-gold-black', 'B&G', 'Ark Royal Ashore (Rose Gold & Black)', 'lucia', 'pickup',
      'On a bedroom dresser in a house.', 'House, Mamey Cir', 'Waning Sands', 'Leonard County',
      'White villa in the south of Waning Sands. Bedroom dresser opposite the bed.', ALL5,
      conflicts=["Guides give the street as Mamey Cir or Mamey Cr."])
watch('bg-ark-royal-quantum-titanium-blue', 'B&G', 'Ark Royal Quantum (Titanium & Blue)', 'jason', 'pickup',
      'In a mansion garage.', 'Mansion garage, Delamore Dr', 'Leaf Links', 'Vice Beach',
      'Mansion near the bridge. Side entrance into the garage; cabinet in the far corner.', ALL5 + ['gamesfuze-watches'])
watch('crowex-octane-kaleidoscope', 'Crowex', "Octane 'Kaleidoscope' (Gold & Sapphire)", 'jason', 'pickup',
      'On a table in an upstairs bedroom of a waterfront mansion.', 'Mansion, Rialto Cswy', 'Casanova Island', 'Vice Beach',
      'White and green villa on the north side. Upstairs, round table by the balcony.', ALL5 + ['powerpyx'])
watch('bg-ark-royal-ashore-chrono-rose-gold-blue', 'B&G', 'Ark Royal Ashore Chrono (Rose Gold & Blue)', 'lucia', 'pickup',
      'In an upstairs bedroom of a villa. Break in through the front door.', 'Villa, Neptune Cir (south)', 'Vespucci Island', 'Vice Beach',
      'Southern villa on the water. Upstairs, left bedroom.', ALL5)
watch('crowex-ambassador-gold-diamond', 'Crowex', 'Ambassador (Gold & Diamond)', 'lucia', 'pickup',
      'In an upstairs bedroom of a villa. Break in through the front door.', 'Villa, Neptune Cir (north)', 'Vespucci Island', 'Vice Beach',
      'Northern white and teal villa. Upstairs, on the TV stand.', ALL5)
watch('crowex-submerge-ratface', 'Crowex', "Submerge 'Ratface' (Steel & Black)", 'jason', 'pickup',
      'On the penthouse roof terrace.', 'Luxx Artemis Heights penthouse', 'Ocean Beach', 'Vice Beach',
      'Take the west elevator to the penthouse and go out to the terrace. By the couch and shopping bags.',
      ALL5 + ['powerpyx', 'gamesfuze-watches'], coords=landmark('L118', 'Luxx Artemis Heights, Ocean Beach, Vice Beach'))
watch('novak-laurent-haute-grandeur-platinum-green', 'Novak Laurent', 'Haute Grandeur (Platinum & Lacquered Green)', 'jason', 'pickup',
      'On the roof terrace of a tower.', 'Condatis roof terrace', 'Ocean Beach', 'Vice Beach',
      'South-west side of the roof terrace, on the grey L-shaped couch.', ALL5,
      coords=landmark('L121', 'Condatis, Ocean Beach, Vice Beach'))
watch('crowex-ambassador-rose-gold-turquoise', 'Crowex', 'Ambassador (Rose Gold & Turquoise)', 'lucia', 'pickup',
      'In a baggage storage room at the cruise port.', 'Terminal E storage room', 'Port Vice City', None,
      'Second door into Terminal E; on the table or cabinet in the storage room.', ALL5)
watch('crowex-octane-plutus', 'Crowex', "Octane 'Plutus' (Platinum & Icy Blue)", 'lucia', 'pickup',
      'In a top-floor apartment. The Snap Gun gets you in through a window.', 'Park Apartments, top floor', 'East of VCIA', None,
      'Second-to-last apartment on the right, bedroom table.', ALL5 + ['powerpyx'])
watch('bg-ark-royal-ashore-black-ceramic', 'B&G', 'Ark Royal Ashore (Black Ceramic)', 'jason', 'pickup',
      'In the guarded room behind the airport Lost and Found.', 'Lost and Found back room', 'Vice City International Airport', None,
      'Airport terminal. Get into the back storage room behind the Lost and Found desk; it is guarded.',
      ALL5 + ['powerpyx'])
watch('novak-laurent-argonaut-platinum-sapphire', 'Novak Laurent', 'Argonaut (Platinum & Sapphire)', 'jason', 'pickup',
      'On a balcony couch at a mansion. Reach it from the roof.', 'Mansion, Ocean Sound Rd', 'Catalan Key', None,
      'Mansion at the end of the cul-de-sac. Climb onto the roof and drop to the pool-side balcony; blue couch.',
      ALL5 + ['powerpyx'])
watch('crowex-submerge-yellow-gold-green', 'Crowex', 'Submerge (Yellow Gold & Green)', 'lucia', 'other',
      'Hidden inside a Domestobot robot. With empty hands, flip it to open its chest compartment.', 'Level-Headed Machining back room', 'Balsero', 'Vice City',
      'Workshop under the highway, north of Salton. Find the Domestobot in the back room.', ALL5 + ['powerpyx'],
      conflicts=['One guide places the Domestobot in a storage unit on NW 17th St instead.'])

# --- Safes --------------------------------------------------------------
watch('bg-ark-royal-ashore-steel-blue', 'B&G', 'Ark Royal Ashore (Steel Blue)', 'jason', 'safe',
      'In a floor safe on a capsized yacht. The code is reported as 731997.', 'Capsized yacht', 'Belpoint', None,
      'Climb in from the back of the overturned yacht. The safe is behind a painting.', ALL5,
      conflicts=['One guide places the yacht off Capri instead of Belpoint.'])
watch('crowex-ambassador-breakfast', 'Crowex', "Ambassador 'Breakfast' (Platinum & Icy Blue)", 'lucia', 'safe',
      'In a stairwell safe at a hotel. The code (reported as 955214) is on a note on the roof after a short scripted sequence.',
      'Marbelle Hotel stairwell safe', 'Crosstown', 'Vice City',
      'Enter by the back door and go upstairs. Collect the code from the roof, then open the ground-floor stairwell safe.',
      ALL5 + ['powerpyx', 'sortiraparis', 'gamesfuze-watches'], coords=landmark('L1690', 'Marbelle Hotel, Crosstown, Vice City'))
watch('novak-laurent-argonaut-rose-gold-blue', 'Novak Laurent', 'Argonaut (Rose Gold & Blue)', 'jason', 'safe',
      'In the back-office safe of an accounting firm.', "Augie's Accounting Solutions", 'Rockridge', 'Vice City',
      'Intimidate the staff and open the cabinet safe in the main office.', ALL5)
watch('novak-laurent-haute-grandeur-gold-white', 'Novak Laurent', 'Haute Grandeur (Yellow Gold & Opaline White)', 'jason', 'safe',
      'In a bedside safe in an apartment.', 'Apartment beside Farmacia Tu Salud', 'Little Cuba', 'Vice City',
      'Left-hand apartment on the side of the building. A ladder gives another way in.', ALL5)
watch('bg-ark-royal-quantum-vr-gamer', 'B&G', 'Ark Royal Quantum (VR gamer’s house)', None, 'safe',
      "In the safe of a house where a resident plays VR. He has to be home; if not, leave and come back.",
      "VR gamer's house", None, None,
      'Guides disagree on where this house is. Check the spots below.', ALL5 + ['gamesfuze-watches'],
      conflicts=['Guides disagree on the finish (Titanium & Gray or Red) and on which character wears it.',
                 'Guides disagree on where the house is: Key Lento near the marina, or Reservoir St in Ambrosia.'],
      availability={'fromChapter': None, 'untilChapter': None, 'missable': 'unknown',
                    'note': 'Reported as a random house: the resident is not always home.', 'sources': ['beebom-watches', 'gamertag']})

# --- Illegal Operations (Key Valuables) ---------------------------------
OP = 'Clear the {gang} operation here and take the watch as a Key Valuable.'
watch('bg-ark-royal-quantum-titanium-black', 'B&G', 'Ark Royal Quantum (Titanium & Black)', 'jason', 'operation',
      OP.format(gang='La Polilla Negra'), 'Watson Bay Safehouse', 'Watson Bay', None,
      'Second floor, on the desk with the security monitors.', ALL5 + ['gamesfuze-watches'])
watch('crowex-octane-elite-bobby-ambrose', 'Crowex', "Octane 'Elite' 'Bobby Ambrose' (Gold & Green)", None, 'operation',
      OP.format(gang='La Polilla Negra'), 'Palmer Fishing warehouse', 'Bobcat Key', None,
      'North building, upstairs office, on the table in the middle of the room.', ALL5 + ['sortiraparis', 'powerpyx'],
      conflicts=['Guides disagree on who wears it: Jason (Beebom) or Lucia only (Sortiraparis).',
                 "One guide also lists it as a reward from a story mission."])
watch('crowex-octane-orca', 'Crowex', "Octane 'Orca' (Steel & Black)", 'jason', 'operation',
      OP.format(gang='Kolt & Associates'), 'Kingpin Bowling back room', 'Port Gellhorn', None,
      'South-side office of the bowling alley, on a small side table.', ALL5 + ['niadb-watches', 'sortiraparis', 'powerpyx', 'gamesfuze-watches'],
      availability={'fromChapter': 2, 'untilChapter': None, 'missable': 'no',
                    'note': 'Reported: if you leave the watch behind, the bowling alley stays available as an operation.',
                    'sources': ['thegameswiki', 'gamertag']})
watch('crowex-ambassador-gold-white', 'Crowex', 'Ambassador (Gold & White)', 'lucia', 'operation',
      OP.format(gang='Guardia Brothers'), 'Casa Guardia', 'Little Cuba', 'Vice City',
      'Third-floor indoor balcony at the north end. Reach it from the rear roof or the spiral stairs.', ALL5,
      conflicts=['One guide says it is in a safe (code 1965) rather than on the balcony.'])
watch('bg-ark-royal-ashore-white-gold-sapphire', 'B&G', 'Ark Royal Ashore (White Gold & Sapphire Pavé)', 'jason', 'operation',
      OP.format(gang='Guardia Brothers'), 'Saber Shipping Facility', 'Balsero', 'Vice City',
      'Use the roof door to reach the upstairs office; the watch is on the sideboard.', ALL5)
watch('crowex-octane-midas', 'Crowex', "Octane 'Midas' (Gold & Diamond)", 'lucia', 'operation',
      'Clear the operation here and take the watch as a Key Valuable.', 'Leonida Carrier Warehouse', 'Balsero', 'Vice City',
      'Garage office desk. Enter by the west garage or the south-east ladder to the roof.', ALL5 + ['powerpyx'])
watch('novak-laurent-argonaut-platinum-diamond', 'Novak Laurent', 'Argonaut (Platinum & Diamond)', 'lucia', 'operation',
      OP.format(gang='PTT Youngin$'), 'Kamar Devon Community Center', 'Southside', 'Vice City',
      'Past the entrance, on the table with the TV and games console.', ALL5 + ['niadb-watches', 'gamesfuze-watches'])
watch('bg-ark-royal-ashore-rose-gold-blue', 'B&G', 'Ark Royal Ashore (Rose Gold & Blue)', 'jason', 'operation',
      OP.format(gang='PTT Youngin$'), 'Trap house by Xero Car Wash', 'Southside', 'Vice City',
      'On the kitchen counter.', ALL5)

# --- Encounters ---------------------------------------------------------
watch('bg-ark-royal-ashore-chrono-platinum-white', 'B&G', 'Ark Royal Ashore Chrono (Platinum & White)', 'lucia', 'encounter',
      'At a small beach camp. Some guides say you have to find it through a morning event: alone, walk the beach until a dog barks and follow it.',
      'Beach camp', 'Dalton Island', None,
      'South-east beach near the Catterline Residence, in the bushes beside slippers and a football.', ALL5 + ['powerpyx'],
      conflicts=['Guides disagree on whether this is a plain pickup or needs the morning barking-dog event.',
                 'Guides disagree on the model name (Ashore Chrono or Ashore).'])
watch('novak-laurent-haute-grandeur-platinum-red', 'Novak Laurent', 'Haute Grandeur (Platinum & Lacquered Red)', 'lucia', 'encounter',
      "Reward from a late-night stranger: drive him home and cover for him when asked. Telling the truth gets you nothing, so save first.",
      'Night stranger encounter', 'Vice Beach', None,
      'Look for the encounter on the streets of Vice Beach after midnight.', ALL5,
      availability={'fromChapter': None, 'untilChapter': None, 'missable': 'permanent',
                    'note': 'Reported missable: the wrong answer gives no watch. Save before the choice.',
                    'sources': ['stealthy', 'gamertag']})

GROUP = {'pickup': 'open', 'other': 'open', 'safe': 'safes', 'operation': 'operations', 'encounter': 'encounters'}
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
items = []
for w in W:
    iid = f"lw-{w['slug']}"
    spawns = [{
        'id': f"{iid}--{slug(w['place'])[:40].strip('-')}", 'kind': 'primary', 'place': w['place'], 'area': w['area'], 'region': w['region'],
        'hint': w['hint'], 'conditions': w['conditions'], 'sources': w['sources'], 'verifiedInGame': False, 'coords': w['coords'],
    }]
    if w['slug'] == 'bg-ark-royal-quantum-vr-gamer':
        spawns = [
            {'id': f'{iid}--key-lento-marina', 'kind': 'primary', 'place': 'House near the marina dock', 'area': 'Key Lento', 'region': None,
             'hint': 'Reported as a random house; reload or come back until the VR player is home.', 'conditions': [],
             'sources': ['beebom-watches'], 'verifiedInGame': False, 'coords': None},
            {'id': f'{iid}--ambrosia-reservoir-st', 'kind': 'alternate', 'place': 'House, Reservoir St', 'area': 'Ambrosia', 'region': None,
             'hint': 'White and green house; the safe is on the hallway table.', 'conditions': [],
             'sources': ['thegameswiki'], 'verifiedInGame': False, 'coords': None},
        ]
    item = {'id': iid, 'name': w['name'], 'manufacturer': w['brand'], 'group': GROUP[w['method']], 'spoiler': False,
            'sources': w['sources'], 'notes': w['notes'], 'character': w['character'],
            'acquisition': {'method': w['method'], 'text': w['how'], **({'requires': w['requires']} if w['requires'] else {}),
                            'sources': w['sources']}}
    if w['conflicts']: item['conflicts'] = w['conflicts']
    if w['availability']: item['availability'] = w['availability']
    item['spawns'] = spawns
    items.append(item)

assert len(items) == 34, len(items)
assert len({i['id'] for i in items}) == 34

S = lambda id, pub, title, url, **kw: {'id': id, 'publisher': pub, 'title': title, 'url': url, 'retrieved': '2026-12-10', **kw}
collection = {
    'schema': 1, 'id': 'luxury-watches', 'revision': 1, 'updated': '2026-12-10', 'category': 'accessories',
    'title': 'Luxury Watches', 'shortTitle': 'Watches',
    'description': 'Designer watches hidden in homes, safes and gang hideouts. Each one counts once and is worn by Jason or Lucia.',
    'kicker': 'Style collection', 'icon': 'watch', 'mapAction': 'Show watch',
    'itemNoun': {'one': 'watch', 'many': 'watches'}, 'locationNoun': {'one': 'spot', 'many': 'spots'},
    'completion': {'label': 'Found', 'action': 'Mark found', 'undoAction': 'Mark not found'},
    'total': {'count': 34, 'status': 'reported',
              'note': 'Most guides list 34 luxury watches, and the in-game counter is reported to read x/34. Not yet confirmed in-game for this app.'},
    'unlock': 'Watches count towards Progress › Collections › Exploration › Discovered Styles. Found watches appear in the wardrobe under Accessories. Reportedly, 10 watches unlock the Move Time Forward cheat and 20 unlock Pause Time of Day (after an ending).',
    'conflicts': [
        'Counts differ: most guides list 34; NiaDB shows 40 watch cards (some look like colour variants) and Dexerto says 33.',
        'Each watch is reported as belonging to Jason or Lucia and must be picked up by that character. Two watches have disputed owners.',
        'Store-bought watches, the Ultimate Edition watch and story-mission watches are not part of the 34.',
    ],
    'groups': [
        {'id': 'open', 'label': 'In homes and buildings', 'description': 'Pick them up. Some need the Snap Gun, a climb or a tool to reach.'},
        {'id': 'safes', 'label': 'In safes', 'description': 'Open the safe; some need a code found nearby.'},
        {'id': 'operations', 'label': 'Gang hideouts', 'description': 'Key Valuables inside Illegal Operations. Clear the hideout to take them.'},
        {'id': 'encounters', 'label': 'Encounters', 'description': 'Tied to an event or stranger. Save before making choices.'},
    ],
    'sources': [
        S('beebom-watches', 'Beebom', 'All GTA 6 Luxury Watches and Where to Find Them', 'https://beebom.com/gta-6-luxury-watches-locations/'),
        S('stealthy', 'Stealthy Gaming', 'GTA 6 luxury watches', 'https://stealthygaming.com/gta-6-luxury-watches/'),
        S('thegameswiki', 'The Games Wiki', 'GTA 6 Luxury Watches', 'https://thegameswiki.com/gta6/wiki/luxury-watches',
          license='CC BY-NC-SA 4.0', note='Cited for facts only; no text reused. The site says its articles are drafted with AI assistance.'),
        S('gamertag', 'GamertagMythras', 'GTA 6 luxury watch locations', 'https://gamertagmythras.com/blog/gta-6/gta-6-luxury-watch-locations'),
        S('powerpyx', 'PowerPyx', 'GTA 6 All Luxury Watches Locations', 'https://www.powerpyx.com/gta-6-all-luxury-watches-locations/',
          note='Work in progress (29 of 34) when retrieved; gives counties only.'),
        S('niadb-watches', 'NiaDB', 'GTA 6 watches', 'https://meowdb.com/gta6/watches',
          note='Used for list membership only. NiaDB asks for a credit link when its data is used.', credit=True),
        S('gamesfuze-watches', 'GamesFuze', 'GTA 6: How to Get a Luxury Watch (Locations)', 'https://gamesfuze.com/locations/gta-6-how-to-get-a-luxury-watch-locations/'),
        S('sortiraparis', 'Sortiraparis', 'Luxury Watches in GTA 6: where to find them', 'https://www.sortiraparis.com/en/what-to-do-in-paris/gaming/articles/359164-luxury-watches-in-gta-6-where-to-find-them-and-the-first-locations'),
        S('gtadb-landmarks', 'GTADB', 'GTA VI Landmarks Data (CC BY 4.0)', 'https://map.gtadb.org', license='CC BY 4.0',
          licenseUrl='https://creativecommons.org/licenses/by/4.0/',
          note=f'Marker positions for named landmarks, from github.com/rolux/gtadb.org at {GTADB_COMMIT[:12]} (map/data/6/landmarks.json). Positions are the building, not the exact spot.'),
    ],
    'retired': [],
    'items': items,
}
out = ROOT / 'src/data/collections/luxury-watches.json'
out.write_text(json.dumps(collection, indent=1, ensure_ascii=False) + '\n')
print(f'wrote {out} with {len(items)} watches')
