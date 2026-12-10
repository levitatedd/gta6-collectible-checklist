# One-off authoring helper kept for provenance: generates
# src/data/collections/randys-wish-list.json from the notes below.
# Every line is our own summary of what the cited guides report (retrieved
# 2026-12-09/10). Nothing here is checked in-game yet. Edit the JSON directly
# from now on; IDs are permanent (see docs/catalog.md).
import json, re, sys

GTADB_COMMIT = '12a297d7fabe492437eb124c4fb9388a9ca7b432'
# Path to map/data/6/landmarks.json from github.com/rolux/gtadb.org at GTADB_COMMIT.
LANDMARKS = json.load(open(sys.argv[1]))
BY_NAME = {}
for lid, row in LANDMARKS.items():
    BY_NAME.setdefault(row[0], []).append((lid, row))
STATUS = 'Status Auto Imports, Crosstown, Vice City'

def landmark(name):
    found = BY_NAME.get(name)
    assert found and len(found) == 1, f'landmark {name!r} must match exactly one GTADB entry, got {len(found or [])}'
    lid, row = found[0]
    x, y = row[1]
    return {'system': 'leonida-m', 'x': round(x, 1), 'y': round(y, 1), 'precision': 'landmark',
            'landmark': name, 'source': 'gtadb-landmarks', 'sourceRef': lid}

import unicodedata
def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '')).strip('-')

V, PS, GG, KG, BB, OZ, NIA, GR, GF, G6 = 'vgc', 'pushsquare', 'gamesgg', 'keengamer', 'beebom', 'ofzen', 'niadb', 'gamesradar', 'gtaforever', 'grandsix'

def item(name, maker, group, list_sources, spawns, notes=(), spoiler=False):
    iid = 'rwl-' + slug(f'{maker} {name}' if maker else name)
    out = {'id': iid, 'name': name, 'manufacturer': maker, 'group': group, 'spoiler': spoiler,
           'sources': list_sources, 'notes': list(notes), 'spawns': []}
    for sp in spawns:
        key, kind, place, area, region, hint, conditions, srcs = sp[:8]
        lm = sp[8] if len(sp) > 8 else None
        out['spawns'].append({'id': f'{iid}--{key}', 'kind': kind, 'place': place, 'area': area, 'region': region,
                              'hint': hint, 'conditions': list(conditions), 'sources': srcs,
                              'verifiedInGame': False, 'coords': landmark(lm) if lm else None})
    return out

VC, LC = 'Vice City', 'Leonard County'
items = [
  item('Zorrusso', 'Granforma', 'intro', [V, PS, BB, GG, KG, OZ, NIA, GF, G6], [
    ('hathaway-apartments', 'primary', 'Hathaway Apartments car park', 'Ocean Beach', 'Vice Beach',
     'Ground-level parking at the apartment block; part of the job that introduces Randy.', ['Part of the introductory job in Chapter 3; it gives you the Key Cloner.'], [PS, GG, KG, GF, G6], 'Hathaway Apartments, Shore Dr, Ocean Beach, Vice Beach'),
    ('ocean-view-poolside-bar', 'alternate', 'Ocean View Poolside Bar', 'Ocean Beach', 'Vice Beach',
     'Reported as an occasional parked spawn.', [], [KG]),
  ], notes=['Has an advanced tracker: keep your speed up on the way to Randy.']),
  item('Vitello', 'Pegassi', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('flamingo-pkwy-villa', 'primary', 'Villa garage, Flamingo Pkwy', 'Waning Sands', LC,
     'Gated villa east of Belville. The car is in the garage on the right side, nearest the house.', ['Randy marks this location after an earlier delivery.'], [V, PS, GG, KG, GF, G6]),
    ('starfish-island-mansion', 'alternate', 'Mansion garage', 'Starfish Island', VC,
     'Some guides place it in a mansion garage on Starfish Island instead.', [], [BB, OZ, KG]),
  ]),
  item("'96 Infernus", 'Pegassi', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('crosstown-police-garage', 'primary', 'Police parking garage, NW 9th St', 'Crosstown', VC,
     'Impounded on the 7th level of the police station garage. Leave by driving up to the roof and taking the stunt ramp.', ['Randy marks this location.', 'One guide gives 5270 as the stairwell door code (unconfirmed).'], [V, PS, GG, KG, GF, G6]),
    ('nw-capri-house', 'alternate', 'House with a jet ski outside', 'Capri', None,
     'Reported a couple of houses before the Ascot Paragon house in north-west Capri.', [], [BB, OZ]),
  ], notes=['Has an advanced tracker.']),
  item('Coquette D10', 'Invetero', 'randy-lead', [V, PS, BB, GG, KG, OZ, GF, G6], [
    ('waxman-island-compound', 'primary', 'Guarded dockside compound', 'Waxman Island', None,
     'Heavily guarded yard on the western docks, parked by red shipping containers behind a gate.', ['Randy marks this location.', 'One guide says the keys are in an upstairs office.'], [V, PS, BB, GG, KG, OZ, GF, G6]),
    ('capri-driveways', 'alternate', 'Residential driveways', 'Capri', None, 'Reported in Capri driveways.', [], [KG]),
  ]),
  item('Paragon', 'Ascot', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('chateau-cellerica', 'primary', 'Garage beside a large house', 'Chateau Cellerica', LC,
     'North of Belville, by a private runway. The car is in the garage next to the house; a gardener works outside.', ['Randy marks this location.'], [V, PS, GG, KG, GF, G6]),
    ('status-auto-imports', 'alternate', 'Status Auto Imports showroom', 'Bayside', VC, 'Reported for sale in the showroom.', [], [GG, KG, G6], STATUS),
    ('banana-hole', 'alternate', 'The Banana Hole bar', 'Ocean Beach', 'Vice Beach', 'Reported in the bar\'s parking.', ['Around 6 PM in-game.'], [GG, KG, G6], 'The Banana Hole, Shore Dr, Ocean Beach, Vice Beach'),
    ('nw-capri-house', 'alternate', 'Corner-block house', 'Capri', None, 'Reported outside a house in north-west Capri.', ['Around 6 PM in-game (one guide).'], [BB, OZ]),
  ]),
  item('Tempesta', 'Pegassi', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('lake-tallaloko-chalet', 'primary', 'Resort chalet driveway', 'Lake Tallaloko', 'Lummox County',
     'Past the tennis courts at the lakeside resort; avoid the front gate guards by following the water.', ['Randy marks this location.', 'Security gives chase; the car handles poorly on dirt.'], [V, PS, GG, KG, GF], 'Tallaloko Lakeside Resort, Lummox County'),
    ('ne-3rd-st-tow-truck', 'alternate', 'Tow truck encounter, NE 3rd St', 'Vice City', VC, 'Reported on the back of a tow truck.', ['Daytime, around 1 PM in-game.'], [GG, KG, G6]),
    ('washington-beach-north', 'alternate', 'Hotel frontage north of Washington Beach', 'Washington Beach', None, 'Reported parked near the marina hotels.', [], [BB, OZ]),
    ('vespucci-island-driveway', 'alternate', 'Residential driveway', 'Vespucci Island', None, 'Reported in a driveway.', [], [KG, G6]),
  ]),
  item('Gauntlet Hellfire', 'Bravado', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('hamlet-m7-junkyard', 'primary', 'Gang junkyard, Galerina St', 'Hamlet', None,
     'Guarded junkyard east of the speedway. Keep low along the right side; the car is at the back.', ['Randy marks this location.'], [V, PS, GG, KG, GF, G6]),
    ('capri-hotel-parking', 'alternate', 'Covered hotel parking', 'Capri', None, 'Reported south-west of the Hair by Clair salon.', [], [GG, KG]),
    ('ambrosia-guarded-building', 'alternate', 'Guarded building', 'Ambrosia', None, 'Reported inside a guarded building.', [], [BB, OZ]),
    ('aural-expert', 'alternate', 'Near Aural Expert, Huevo St', 'Ocean Beach', 'Vice Beach', 'Reported parked near the store.', [], [KG], 'Aural Expert, Huevo St, Ocean Beach, Vice Beach'),
  ]),
  item('Furia', 'Piccia', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('palladia-ln-mansion', 'primary', 'Waterfront mansion garage, Palladia Ln', 'Peacock Estates', VC,
     'Skip the gate: hop the hedge on the left and go between the water and the garage. Open the shutters to drive out.', ['Randy marks this location.'], [V, PS, GG, KG, GF, G6]),
    ('vespucci-island-driveway', 'alternate', 'Residential driveway', 'Vespucci Island', None, 'Reported in a driveway on Vespucci Island.', [], [GG, KG]),
    ('starfish-island-mansion', 'alternate', 'Mansion garage', 'Starfish Island', VC, 'Some guides place it in a Starfish Island mansion.', [], [BB, OZ]),
  ]),
  item('Banshee', 'Bravado', 'randy-lead', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('sunrise-premium-autos', 'primary', 'Sunrise Premium Autos, El Joven Blvd', 'Southside', VC,
     'Showroom car facing the big glass front. Clone the key and drive out through the glass.', ['Randy marks this location.', 'Leaving through the window unlocks a trophy.'], [V, PS, BB, GG, KG, OZ, GF, G6], 'Sunrise Premium Autos, El Joven Blvd, Southside, Vice City'),
    ('sweetbay-inn', 'alternate', 'Sweetbay Inn, East Buckley Dr', 'Capri', None, 'Reported parked outside the inn late at night.', ['Around 3 AM in-game.'], [GG, KG, OZ, G6]),
  ]),
  item('Itali RSX', 'Grotti', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('status-auto-imports', 'primary', 'Status Auto Imports showroom', 'Bayside', VC, 'Reported for sale in the showroom.', [], [PS, GG, KG, GF, G6], STATUS),
    ('vespucci-island-garage', 'alternate', 'Private garage (alarmed door)', 'Vespucci Island', None, 'Use the side entrance; the garage door is alarmed.', [], [GG, KG, OZ, G6]),
    ('north-capri-mansions', 'alternate', 'Mansions in northern Capri', 'Capri', None, 'Reported outside or in garages of northern Capri properties.', [], [V, PS, KG]),
    ('rialto-islands-garages', 'alternate', 'Mansion garages', 'Rialto Islands', None, 'Reported at high-end homes and mansion garages.', [], [BB, OZ, GF]),
    ('vice-dock-car-meet', 'alternate', 'Vice Dock car meet', 'Downtown', VC, 'Reported at the car meet, rarely.', [], [GF]),
  ]),
  item('Cypher', 'Übermacht', 'free-roam', [V, BB, GG, KG, OZ, NIA, GF, G6], [
    ('southside-dealership', 'primary', 'Übermacht dealership, El Joven Blvd', 'Southside', VC, 'Several parked outside the dealership.', [], [V, BB, GG, KG, OZ, GF], 'Ubermacht Dealership, El Joven Blvd, Southside, Vice City'),
    ('shore-drive-hotel', 'alternate', 'Outside Dominion Hotel, Shore Dr', 'Ocean Beach', 'Vice Beach', 'Reported parked outside the hotel.', [], [GG, KG], 'Dominion Hotel, Shore Dr, Ocean Beach, Vice Beach'),
    ('cirque-de-cuisine', 'alternate', 'Outside Cirque de Cuisine, Shore Dr', 'Ocean Beach', 'Vice Beach', 'Reported parked outside the restaurant.', [], [KG, G6], 'Cirque de Cuisine, Shore Dr, Ocean Beach, Vice Beach'),
    ('vice-dock-car-meet', 'alternate', 'Vice Dock car meet', 'Downtown', VC, 'Reported at the car meet, rarely.', [], [GF]),
  ]),
  item('Toros', 'Pegassi', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('pegassi-residences', 'primary', 'Pegassi Residences entrance, Bayside Dr', 'Tequesta', VC, 'Reported parked near the entrance; no garage break-in needed.', ['Evening, around 6:30 PM in-game.'], [PS, GG, KG, G6]),
    ('southside-showroom', 'alternate', 'Showroom, El Joven Blvd', 'Southside', VC, 'Reported in a showroom in north-east Southside.', [], [GG, KG, G6]),
    ('paradise-wines', 'alternate', 'Outside Paradise Wines', 'Kelly County', None, 'Reported outside the vineyard bar.', [], [PS, GF]),
    ('starfish-island-homes', 'alternate', 'High-end homes', 'Starfish Island', VC, 'Reported at high-end homes.', [], [GF]),
    ('rialto-islands-garage', 'alternate', 'Mansion garage', 'Rialto Islands', None, 'Reported in a mansion garage.', [], [BB, OZ]),
    ('downtown', 'alternate', 'Downtown streets', 'Downtown', VC, 'Reported driving south of the Lombank building, or outside the NINE1NINE club.', [], [V]),
  ]),
  item('Growler', 'Pfister', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('southside-dealership', 'primary', 'Marlin Motors forecourt, El Joven Blvd', 'Southside', VC, 'Reported parked out front, across the road from a Ron convenience store.', [], [V, BB, GG, KG, OZ, GF, G6], 'Marlin Motors, El Joven Blvd, Southside, Vice City'),
    ('fig-st-garage', 'alternate', 'Multi-storey car park, Fig St', 'Ocean Beach', 'Vice Beach', 'Reported inside the car park.', [], [PS, GG, KG, G6]),
    ('north-capri-homes', 'alternate', 'Luxury home driveways', 'Capri', None, 'Reported in driveways in northern Capri.', [], [PS, GF]),
    ('keypad-garage', 'alternate', 'Keypad garage', 'La Perle', None, 'A separate pink Growler is reported in a code-locked garage tied to a story character\'s apartment.', [], [BB, OZ, NIA]),
  ]),
  item('Windsor Drop', 'Buckingham', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('status-auto-imports', 'primary', 'Status Auto Imports, Caledonia Blvd', 'Bayside', VC, 'Reported at the back of the showroom, to the right of the entrance.', [], [PS, GG, KG, G6], STATUS),
    ('capri-driveways', 'alternate', 'Residential driveways', 'Capri', None, 'Reported in Capri driveways.', [], [PS, GG, KG, G6]),
    ('y-hotel', 'alternate', 'Y Hotel', 'Washington Beach', 'Vice Beach', 'Reported outside the hotel.', [], [PS, KG, GF]),
    ('tallaloko-hillside-homes', 'alternate', 'Hillside homes', 'Lake Tallaloko', 'Lummox County', 'Reported at properties around the lake.', [], [PS, GF]),
    ('starfish-island-garage', 'alternate', 'Mansion garage', 'Starfish Island', VC, 'Reported next to the Vitello in some guides.', [], [BB, OZ]),
    ('crosstown-pawn', 'alternate', 'Pawn shop parking lot', 'Crosstown', VC, 'Reported in the lot, sometimes.', ['Daytime only (one guide).'], [V], 'Vice City Pawn, Crosstown, Vice City'),
  ]),
  item('Carbonizzare', 'Grotti', 'free-roam', [V, BB, GG, KG, OZ, NIA, GF, G6], [
    ('capri-public-parking', 'primary', 'Public parking', 'Capri', None, 'Reported in public car parks; not a guaranteed spawn.', [], [BB, GG, KG, OZ, G6]),
    ('tequesta-tech-store', 'alternate', 'Next to the Tech Point store', 'Tequesta', VC, 'Reported parked beside the electronics store.', [], [V, GG], 'Tech Point, Tequesta, Vice City'),
    ('tequesta-condo-alley', 'alternate', 'Alley under the Aurum Condominiums', 'Tequesta', VC, 'Reported in the alley beneath the condos.', [], [GF]),
    ('status-auto-imports', 'alternate', 'Status Auto Imports', 'Bayside', VC, 'Reported at the showroom.', [], [GF], STATUS),
    ('aural-expert', 'alternate', 'Near Aural Expert', 'Ocean Beach', 'Vice Beach', 'Reported in a lot near the store.', [], [KG], 'Aural Expert, Huevo St, Ocean Beach, Vice Beach'),
  ]),
  item('Baller ST-D', 'Gallivanter', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('southside-showroom', 'primary', 'Gallivanter showroom, El Joven Blvd', 'Southside', VC, 'Reported outside the brand\'s showroom.', [], [PS, GG, KG, OZ, GF, G6]),
    ('casanova-island', 'alternate', 'Residential driveway', 'Casanova Island', None, 'Reported in a driveway.', [], [GG, KG, G6]),
    ('capri-country-club', 'alternate', 'Outside Capri Country Club', 'Capri', None, 'Reported outside the club.', [], [GF]),
    ('starfish-island-garage', 'alternate', 'Mansion garage', 'Starfish Island', VC, 'Reported in mansion garages on Starfish or Rialto Islands.', [], [PS, BB, OZ, GF]),
    ('peacock-bay-port', 'alternate', 'Port parking lot', 'Peacock Bay', VC, 'Reported west of the Catalan Key label, sometimes.', [], [V]),
  ]),
  item('Jugular', 'Ocelot', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('north-belville-garage', 'primary', 'Locked garage beside a house', 'Belville', LC, 'Northern edge of Belville (Chastity Ave); use the WAiNK app to check the car before breaking in. Come back later if it is not there.', [], [V, PS, BB, GG, KG, OZ, G6]),
    ('atlantic-ave-bite', 'alternate', 'Outside BITE, Atlantic Ave', 'Ocean Beach', 'Vice Beach', 'Reported parked outside the restaurant, rarely.', [], [PS, GG, KG, GF]),
    ('downtown-nightclub', 'alternate', 'Outside The Vault nightclub', 'Downtown', VC, 'Reported outside the club at night, rarely.', [], [PS, KG, GF], 'The Vault, Downtown, Vice City'),
    ('gloriana-key-car-meet', 'alternate', 'Grandstand car park car meet', 'Gloriana Key', None, 'Reported at a small car meet in southern Gloriana Key.', [], [GF]),
    ('waxman-ferry', 'alternate', 'Ferry queue', 'Waxman Island', None, 'Reported waiting for the ferry in southern Waxman Island, rarely.', [], [GF]),
  ]),
  item('Dubsta', 'Benefactor', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('downtown-nine1nine', 'primary', 'Opposite NINE1NINE, NE 7th St', 'Downtown', VC, 'Reported in the parking spaces across from the club.', [], [PS, GG, KG, GF, G6], 'NINE1NINE, Downtown, Vice City'),
    ('status-auto-imports', 'alternate', 'Outside Status Auto Imports', 'Bayside', VC, 'Reported parked outside the showroom.', [], [GG, KG, G6], STATUS),
    ('vcia-car-repair', 'alternate', 'Outside a car repair shop near the airport', 'Vice City', VC, 'Reported outside N-X 94 Vice Car Repair near VCIA.', [], [GF]),
    ('rialto-starfish-homes', 'alternate', 'High-end homes', 'Rialto Islands', None, 'Reported at high-end homes on the Rialto Islands and Starfish Island.', [], [PS, GF]),
    ('vice-beach-promenade', 'alternate', 'Beach promenade kerb', 'Vice Beach', None, 'Reported at the roadside by the beach; try different times.', [], [BB, OZ]),
    ('grassrivers-park', 'alternate', 'National park parking lot', 'Grassrivers', None, 'Reported south-west of the gas station, sometimes.', [], [V]),
  ]),
  item('Neon', 'Pfister', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA], [
    ('belville-houses', 'primary', 'Outside houses', 'Belville', LC, 'Reported outside Belville houses, including a large lakeside mansion north of town.', [], [V, GG, PS, GF, G6]),
    ('peacock-estates', 'alternate', 'Mansions', 'Peacock Estates', VC, 'Reported at Peacock Estates mansions.', [], [PS, KG, GF, G6]),
    ('vice-beach-roadside', 'alternate', 'Roadside by the beach', 'Vice Beach', None, 'Reported by the beach strip.', ['Better chance in the evening.'], [BB, OZ]),
    ('ocean-view-poolside-bar', 'alternate', 'Ocean View Poolside Bar', 'Ocean Beach', 'Vice Beach', 'Reported as a parked spawn.', [], [KG]),
    ('capri-driveways', 'alternate', 'Residential driveways', 'Capri', None, 'Reported in Capri suburbs.', [], [KG, G6]),
  ]),
  item('Jubilee', 'Buckingham', 'free-roam', [V, PS, BB, GG, KG, OZ, NIA, GR], [
    ('status-auto-imports', 'primary', 'Status Auto Imports, behind reception', 'Bayside', VC, 'Reported behind the reception desk.', [], [GG, KG, G6], STATUS),
    ('capri-mansions', 'alternate', 'Mansion driveways', 'Capri', None, 'Reported at walled houses and mansions in northern Capri.', [], [GG, KG, OZ, G6]),
    ('belville-driveways', 'alternate', 'Driveways', 'Belville', LC, 'Reported in Belville driveways, including the house with the Jugular garage.', [], [V, PS, GF]),
    ('rialto-islands-mansion', 'alternate', 'Mansion', 'Rialto Islands', None, 'Reported at high-end homes; visible without breaking in.', [], [PS, BB, OZ, GF]),
  ]),
  item("'64 Mamba GT", 'Declasse', 'final', [V, PS, GG, KG, OZ, G6], [
    ('leaf-links-mansion', 'primary', 'Guarded mansion', 'Leaf Links', 'Vice Beach',
     'Find the key on the table behind the sofa in the main house, then take the car from behind the building on the right.', ['Added by a later Randy job after several deliveries.'], [V, PS, GG, KG, G6]),
  ], spoiler=True, notes=['Has an advanced tracker.', 'Not on Randy\'s written board; added by a mission.']),
  item('Thrax', 'Truffade', 'final', [V, PS, GG, KG, OZ, G6], [
    ('dalton-island-club', 'primary', 'Dalton Island Club car park', 'Dalton Island', None,
     'Parked opposite the spa with two guards nearby. Reached by ferry; drive it back onto the ferry to leave.', ['Randy\'s last request, after the other deliveries.'], [V, PS, GG, KG, OZ, G6]),
  ], spoiler=True),
]

for it in items:
    extra = [G6] + ([GF] if it['group'] != 'final' else [])
    it['sources'] = it['sources'] + [x for x in extra if x not in it['sources']]
    for sp in it['spawns']:
        if sp['coords'] and sp['coords']['landmark'] == STATUS:
            sp['conflicts'] = ['Guides place Status Auto Imports in Bayside; GTADB lists it in Crosstown. The marker uses GTADB\'s position.']

sources = [
  {'id': 'ign', 'publisher': 'IGN', 'title': "Randy's Car List – Static Car Locations", 'url': 'https://www.ign.com/wikis/gta-6/Randy%27s_Car_List_-_Static_Car_Locations', 'retrieved': None, 'note': 'Starting reference supplied by Mike. Blocked to automated access, so it has not been compared yet.'},
  {'id': V, 'publisher': 'VGC', 'title': "GTA 6: All Randy's Wish List car locations", 'url': 'https://www.videogameschronicle.com/guide/gta-6-randys-wish-list-car-locations/', 'retrieved': '2026-12-10'},
  {'id': PS, 'publisher': 'Push Square', 'title': "GTA 6: Randy's Wish List vehicle locations", 'url': 'https://pushsquare.com/guides/gta-6-randys-wish-list-vehicle-locations', 'retrieved': '2026-12-10'},
  {'id': GG, 'publisher': 'games.gg', 'title': "All Randy's car locations in GTA 6", 'url': 'https://games.gg/grand-theft-auto-vi/guides/all-randys-car-locations-gta-6/', 'retrieved': '2026-12-10'},
  {'id': KG, 'publisher': 'KeenGamer', 'title': "GTA 6: All Randy's Wish List car locations and rewards", 'url': 'https://www.keengamer.com/articles/guides/gta-6-all-randys-wish-list-car-locations-and-rewards/', 'retrieved': '2026-12-10'},
  {'id': BB, 'publisher': 'Beebom', 'title': "GTA 6 Randy's Wishlist car locations", 'url': 'https://beebom.com/gta-6-randys-wishlist-car-locations/', 'retrieved': '2026-12-10'},
  {'id': OZ, 'publisher': 'Of Zen and Computing', 'title': "All Randy's car locations in GTA 6", 'url': 'https://www.ofzenandcomputing.com/all-randys-car-locations-in-gta-6/', 'retrieved': '2026-12-10'},
  {'id': NIA, 'publisher': 'NiaDB', 'title': 'GTA 6 rare cars (Randy\'s WANTED board)', 'url': 'https://meowdb.com/gta6/rare-cars', 'retrieved': '2026-12-10', 'note': 'Used for list membership only. NiaDB asks for a credit link when its data is used.'},
  {'id': GF, 'publisher': 'GTA Forever', 'title': "Randy's Wish List", 'url': 'https://gtaforever.com/gta-6/vehicles/randys-wish-list/', 'retrieved': '2026-12-10', 'note': 'Lists 20 cars (9 hinted, 11 unfixed) and leaves out the two final requests.'},
  {'id': G6, 'publisher': 'GrandSix', 'title': 'GTA 6 vehicles: Randy\'s list', 'url': 'https://grandsix.gg/vehicles/', 'retrieved': '2026-12-10'},
  {'id': 'gtadb-landmarks', 'publisher': 'GTADB', 'title': 'GTA VI Landmarks Data (CC BY 4.0)', 'url': 'https://map.gtadb.org', 'retrieved': '2026-12-10', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/', 'note': f'Marker positions for named landmarks, from github.com/rolux/gtadb.org at {GTADB_COMMIT[:12]} (map/data/6/landmarks.json). Positions are the landmark, not the exact parking spot.'},
  {'id': GR, 'publisher': 'GamesRadar+', 'title': "GTA 6 Randy's cars", 'url': 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-randy-cars/', 'retrieved': '2026-12-10', 'note': 'Used for list membership only.'},
]

# Revision 1 dropped the "U" from Ubermacht in these IDs. Progress moves to the new ID.
RETIRED = [{'id': 'rwl-bermacht-cypher', 'replacedBy': 'rwl-ubermacht-cypher', 'reason': 'ID typo (missing u) fixed in revision 2'}] + [
  {'id': f'rwl-bermacht-cypher--{k}', 'replacedBy': None, 'reason': 'ID typo (missing u) fixed in revision 2'}
  for k in ['southside-dealership', 'shore-drive-hotel', 'cirque-de-cuisine', 'vice-dock-car-meet']]

collection = {
  'schema': 1,
  'id': 'randys-wish-list',
  'revision': 2,
  'updated': '2026-12-10',
  'category': 'vehicles',
  'title': "Randy's Wish List",
  'shortTitle': "Randy's cars",
  'description': 'Rare cars Randy wants delivered to his garage. Each car counts once, however many places it can turn up.',
  'itemNoun': {'one': 'car', 'many': 'cars'},
  'completion': {'label': 'Delivered', 'action': 'Mark delivered', 'undoAction': 'Mark not delivered'},
  'total': {'count': 22, 'status': 'reported', 'note': 'Most guides list 20 cars on Randy\'s list plus two final requests (22). Not yet confirmed in-game for this app.'},
  'conflicts': [
    'Counts differ: Push Square lists 20 (no Cypher or Carbonizzare), GTA Forever 20 (no final requests), NiaDB\'s board 19 (no Coquette D10). VGC, games.gg, KeenGamer, Of Zen and GrandSix list all 22.',
    'Several guides disagree about where the free-roam cars appear. Each spot lists the guides that report it; spots reported by only one guide are marked as such.',
    'Status Auto Imports is placed in Bayside by guides and in Crosstown by GTADB.',
  ],
  'unlock': 'Opens in Chapter 3 once Randy introduces the Key Cloner. Progress also shows in the game under Robberies › Randy\'s Wish List.',
  'groups': [
    {'id': 'intro', 'label': 'Intro job', 'description': 'Stolen during the job that introduces Randy.'},
    {'id': 'randy-lead', 'label': "Randy's leads", 'description': 'Randy marks the location after earlier deliveries.'},
    {'id': 'free-roam', 'label': 'Find them yourself', 'description': 'No marker: check reported spots. Spawns are not guaranteed; leave the area or reload and check again.'},
    {'id': 'final', 'label': 'Final requests', 'description': 'Added near the end of the list. Hidden by default to avoid spoilers.'},
  ],
  'sources': sources,
  'retired': RETIRED,
  'items': items,
}
json.dump(collection, sys.stdout, ensure_ascii=False, indent=1)
print()
