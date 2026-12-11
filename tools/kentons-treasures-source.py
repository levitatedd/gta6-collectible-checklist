# One-off authoring helper kept for provenance (#28). Generates both
#   src/data/collections/kentons-treasures.json
#   src/data/collections/underwater-discoveries.json
# from the research notes below. Every line is our own summary of what the
# cited guides report (retrieved 2026-12-10). Nothing is checked in-game yet.
# No GTADB landmark has a position for any dive site, so every location has
# coords null. Edit the JSON directly from now on; IDs are permanent
# (docs/catalog.md). Run: python3 tools/kentons-treasures-source.py
import json, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UPDATED = '2026-12-10'

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '')).strip('-')

def src(id, publisher, title, url, note=None, **extra):
    out = {'id': id, 'publisher': publisher, 'title': title, 'url': url, 'retrieved': UPDATED}
    if note: out['note'] = note
    out.update(extra)
    return out

KG, PPK, PPU, GF, GN, NIA, GB, FB, P1 = 'keengamer-kenton', 'powerpyx-kenton', 'powerpyx-underwater', 'gfinity', 'gamingnet', 'niadb-kenton', 'gtaboss', 'finalboss', 'playerone'
SOURCES = {
    KG: src(KG, 'KeenGamer', "GTA 6: All 7 Kenton's Treasure set locations and rewards",
            'https://www.keengamer.com/articles/guides/gta-6-all-7-kentons-treasure-set-locations-and-rewards/'),
    PPK: src(PPK, 'PowerPyx', "GTA 6: Kenton Sets (Search the Dive Sites) locations", 'https://www.powerpyx.com/?p=381158'),
    PPU: src(PPU, 'PowerPyx', 'GTA 6: All 33 Underwater Discovery locations', 'https://www.powerpyx.com/?p=380060'),
    GF: src(GF, 'Gfinity', 'GTA 6: All 33 Underwater Discoveries & locations guide',
            'https://www.gfinityesports.com/article/gta-6-all-33-underwater-discoveries-locations-guide'),
    GN: src(GN, 'Gaming.net', 'GTA 6 Underwater Discoveries guide', 'https://www.gaming.net/gta-underwater-discoveries-guide/'),
    NIA: src(NIA, 'NiaDB', 'GTA 6 Kenton wrecks', 'https://meowdb.com/gta6/collectibles/kenton-wrecks',
             'Lists six wrecks and names treasures once a second source confirms them. NiaDB asks for a credit link when its data is used.', credit=True),
    GB: src(GB, 'GTA Boss', "GTA 6 Kenton's Treasures map", 'https://www.gtaboss.gg/gta-6/collectibles/kentons-treasures',
            'Lists all seven dive sites; names the pieces for two of them.'),
    FB: src(FB, 'FinalBoss', 'GTA 6 Kenton diving guide: shipwreck sets and 33 underwater discoveries',
            'https://finalboss.io/gta-6-kenton-underwater-discoveries'),
    P1: src(P1, 'Player.One', 'GTA 6 underwater treasure guide: hidden wrecks and all 33 discoveries',
            'https://www.player.one/gta-6-underwater-treasure-guide-reveals-how-find-hidden-wrecks-complete-all-33-discoveries-164733'),
}
GTADB = {'id': 'gtadb-landmarks', 'publisher': 'GTADB', 'title': 'GTA VI Landmarks Data (CC BY 4.0)', 'url': 'https://map.gtadb.org',
         'retrieved': UPDATED, 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/',
         'note': "Position of Island Dreams Boat Charters (L4394), from github.com/rolux/gtadb.org at 12a297d7fabe (map/data/6/landmarks.json). GTADB has no positioned entry for any dive site."}

DIVE = ['underwater', 'offshore']
EQUIP = ['Scuba gear (on Kenton\'s boat and some other boats)', 'Metal detector (weapon wheel, from Island Dreams)']

# --- Kenton's Treasures -------------------------------------------------------
# (group id, label, discovery item id or None, area, hint, unlock, availability, piece names)
EARLY = {'fromChapter': 1, 'untilChapter': None, 'missable': 'no',
         'note': 'Kenton marks these first, after Island Dreams. Guides say the dive sites stay available after the story.', 'sources': [PPK, FB]}
MIDDLE = {'fromChapter': 1, 'untilChapter': None, 'missable': 'no',
          'note': 'Kenton marks these after you hand in the first two sets and check in with him. Guides say story progress may be needed and the sites stay available after the story.',
          'sources': [PPK, FB, KG]}
LATE = {'fromChapter': 3, 'untilChapter': None, 'missable': 'no',
        'note': 'Kenton is away for a while after Chapter 1. He sends these two sites after a Chapter 3 job for him. Guides say they stay available after the story.',
        'sources': [PPK]}

GROUP_WHEN = {id(EARLY): 'Marked first, after Island Dreams.', id(MIDDLE): 'Marked after the first two sets are handed in.', id(LATE): 'Marked last, in Chapter 3.'}

SETS = [
    ('noche', 'Nuestra Señora de la Noche', 'ud-nuestra-senora-de-la-noche', 'Key Lento',
     'Wreck off the south of Key Lento.', EARLY, [KG, PPK, GB, NIA],
     ['Antique Candlestick', 'Dragon Pipe', 'Ivory Saint', 'Pewter Gauntlet', 'Purple Gemstone', 'Serpentine Statue', 'Stained Doubloon']),
    ('etica-laxa', 'Nuestra Señora de la Ética Laxa', 'ud-nuestra-senora-de-las-etica-laxa', 'Abismo Key',
     'Wreck south of Key Lento, off Abismo Key.', EARLY, [KG, PPK, GB, NIA],
     ['Golden Pendant', 'Golden Chalice', 'Ancient Snuff Box', 'Ceremonial Spoon', 'Battered Doubloon']),
    ('cinco-torres', 'Urca de Cinco Torres', 'ud-urca-de-cinco-torres', 'Key Lento',
     'Wreck off south-east Key Lento, near the small green islands.', MIDDLE, [KG, PPK],
     ['Ancient Ceremonial Mask', 'Ceremonial Plate', 'Golden Glove', 'Jade-Eye Cup', 'Rusty Doubloon', 'Sacred Necklace']),
    ('lujuriosa', 'Nuestra Señora Lujuriosa', 'ud-nuestra-senora-lujuriosa', 'Key Lento',
     'Wreck off south-east Key Lento, close to Urca de Cinco Torres.', MIDDLE, [KG, PPK],
     ['Ceremonial Bowl', 'Ceremonial Knife', 'Golden Llama', 'Golden Statuette', 'Jade-Lobe Tankard', 'Shiny Doubloon']),
    ('santa-sierra', 'Urca de Santa Sierra', 'ud-urca-de-santa-sierra', 'Key Lento',
     'Wreck in open water east of Key Lento, the farthest of the Key Lento wrecks.', MIDDLE, [KG, PPK],
     ['Brass Spyglass', 'Dividing Compass', 'Ornate Pocket Watch', 'Santa Sierra Bell', 'Silver Hip Flask', 'Worn Doubloon']),
    ('bobcat', 'Bobcat Dive Site', None, 'Bobcat Key',
     'Open-water dive west of Bobcat Key, off the west coast of Mariana County. No wreck.', LATE, [KG, PPK, GB],
     ['Astrolabe', "Captain's Whistle", 'Ceramic Pirate', 'Ivory Sundial', 'Naval Hourglass', "Pirate's Buckle"]),
    ('belpoint', 'Belpoint Strait', None, 'Belpoint',
     'Deep open-water dive off the southern tip of Belpoint, west of Bobcat Bight. No wreck.', LATE, [KG, PPK, GB],
     ['Ancient Bracelet', 'Ancient Ingot', 'Avian Plate', 'Golden Fish', "Lover's Grail"]),
]

def treasure_items():
    items = []
    for gid, label, disc, area, hint, avail, srcs, pieces in SETS:
        for name in pieces:
            iid = f'kt-{gid}-{slug(name)}'
            spawn = {'id': f'{iid}--dive-site', 'kind': 'primary', 'place': label, 'area': area, 'region': 'Mariana County',
                     'hint': hint, 'conditions': [], 'sources': [KG, PPK], 'verifiedInGame': False, 'tags': DIVE, 'coords': None}
            if disc: spawn['sameAs'] = f'{disc}--site'
            item = {'id': iid, 'name': name, 'group': gid, 'spoiler': False, 'sources': srcs, 'notes': [],
                    'acquisition': {'method': 'pickup',
                                    'text': 'Dive at the site and sweep the seabed with the metal detector; it beeps faster as you get close. Take it back to Kenton.',
                                    'requires': EQUIP, 'sources': [KG, PPK, P1]},
                    'availability': avail, 'spawns': [spawn]}
            if disc: item['related'] = [disc]
            items.append(item)
    return items

kenton = {
    'schema': 1, 'id': 'kentons-treasures', 'revision': 1, 'updated': UPDATED, 'category': 'treasure',
    'title': "Kenton's Treasures", 'shortTitle': "Kenton's treasures",
    'description': 'Sunken treasure Kenton Rees asks Jason to recover from seven dive sites. Each piece counts once; a set is complete when all its pieces are recovered.',
    'kicker': 'Dive collection', 'icon': 'treasure', 'itemNoun': {'one': 'treasure', 'many': 'treasures'},
    'locationNoun': {'one': 'dive site', 'many': 'dive sites'}, 'mapAction': 'Show dive site',
    'completion': {'label': 'Recovered', 'action': 'Mark recovered', 'undoAction': 'Mark not recovered'},
    'total': {'count': 41, 'status': 'reported',
              'note': 'KeenGamer and PowerPyx both list 41 pieces in 7 sets. Guides report that 5 of the 7 sets count towards 100% completion. Not yet confirmed in-game for this app.'},
    'unlock': "Opens in Chapter 1 after Jason's mission Island Dreams for Kenton Rees in Key Lento. Kenton then calls and marks dive sites a few at a time. Progress also shows in the game under Kenton Rees in the Progress menu.",
    'availability': {'fromChapter': 1, 'untilChapter': None, 'missable': 'no',
                     'requires': ['Island Dreams (Chapter 1, Jason)'],
                     'note': 'Guides say Kenton is away for a while after Chapter 1 and that his dive sites stay available after the story.',
                     'sources': [KG, PPK, FB]},
    'conflicts': [
        "Nuestra Señora del Ocio, the wreck from Island Dreams, holds 10 gold doubloons. KeenGamer and PowerPyx say it isn't one of Kenton's seven sets; NiaDB lists it among his wrecks. It is tracked here only as an Underwater Discovery.",
        "PowerPyx's set guide says all seven sets count as Underwater Discoveries, but Bobcat Dive Site and Belpoint Strait aren't in its own (or anyone's) list of 33 discoveries.",
        'Payouts: KeenGamer reports $200 per treasure plus a set bonus of unstated size. No other guide gives amounts, so the app shows none.',
    ],
    'groups': [{'id': gid, 'label': label, 'description': f'{len(pieces)} pieces. {GROUP_WHEN[id(avail)]}'}
               for gid, label, _, _, _, avail, _, pieces in SETS],
    'sources': [SOURCES[k] for k in (KG, PPK, GB, NIA, FB, P1)] + [GTADB],
    'items': treasure_items(),
}

# --- Underwater Discoveries ---------------------------------------------------
# (name, group, area, region or None, hint, sources, conflicts, related set)
ALL3 = [GF, PPU, GN]
DISC = [
    ('Burg Facility 1', 'burg', 'Mile Zero Air Station', 'Mariana County', 'West of Mile Zero Air Station, below a yellow platform on the surface. Go in through the hatch.', ALL3, []),
    ('Burg Facility 2', 'burg', 'Little Hardin Island', 'Leonard County', 'East of Little Hardin Island, below a yellow surface platform.', ALL3, []),
    ('Burg Facility 3', 'burg', 'Wild Hog Point', 'Kelly County', 'Off the west coast at Wild Hog Point, below a yellow surface platform.', ALL3, []),
    ('Burg Facility 4', 'burg', 'Mile Zero Air Station', 'Mariana County', 'North of Mile Zero Air Station, below a yellow platform that sticks out of the water.', ALL3, []),
    ('Burg Facility 5', 'burg', 'Key Lento', 'Mariana County', 'East of Key Lento, below a yellow surface platform.', ALL3, []),
    ('Nuestra Señora de las Ética Laxa', 'kenton', 'Abismo Key', 'Mariana County', "South of Key Lento, off Abismo Key. One of Kenton's treasure sites.", ALL3 + [KG], [], 'etica-laxa'),
    ('Nuestra Señora de la Noche', 'kenton', 'Key Lento', 'Mariana County', "South of Key Lento. One of Kenton's treasure sites.", ALL3 + [KG], [], 'noche'),
    ('Nuestra Señora del Ocio', 'kenton', 'Key Lento', 'Mariana County', 'East of Key Lento. You dive here during Island Dreams, which registers it.', ALL3 + [KG, P1], [], None),
    ('Nuestra Señora Lujuriosa', 'kenton', 'Key Lento', 'Mariana County', "South-east of Key Lento, near Urca de Cinco Torres. One of Kenton's treasure sites.", ALL3 + [KG], [], 'lujuriosa'),
    ('Urca de Cinco Torres', 'kenton', 'Key Lento', 'Mariana County', "Off south-east Key Lento. One of Kenton's treasure sites.", ALL3 + [KG], [], 'cinco-torres'),
    ('Urca de Santa Sierra', 'kenton', 'Key Lento', 'Mariana County', "East of Key Lento in open water. One of Kenton's treasure sites; Kenton marks it later.", ALL3 + [KG], [], 'santa-sierra'),
    ('Aquatic Bones', 'remains', 'Bobcat Key', 'Mariana County', 'Deep water west-south-west of Bobcat Key, near a hooked beach.', ALL3, []),
    ('Bobcat Key Carcass', 'remains', 'Bobcat Key', 'Mariana County', "South of Bobcat Key's airstrip, north-west of Watson Bay.", ALL3, []),
    ('Capri Sound Carcass', 'remains', 'Capri', 'Mariana County', 'Shallow water between Capri and Belpoint.', ALL3, []),
    ('Leonida Bay Carcass', 'remains', 'Watson Bay', 'Mariana County', 'Offshore, south-west of Watson Bay.', ALL3, []),
    ('Coral Farm', 'landmarks', 'Mile Zero Air Station', 'Mariana County', 'South of Mile Zero Air Station, east of the Wrecked Galleon.', ALL3, []),
    ('Kraken Sculpture', 'landmarks', 'Gloriana Key', 'Vice-Dale County', 'Far offshore south of Gloriana Key, near the southern edge of the map.', ALL3, []),
    ('Selfie Circle', 'landmarks', 'Vice Beach', None, 'A ring of sunken statues offshore, east of Vice Beach.', ALL3,
     ['Gfinity places it off Vice Beach in Vice-Dale County; PowerPyx and Gaming.net list it under Kelly County.']),
    ('Trolley Car Reefs', 'landmarks', None, None, 'Offshore reef of sunken trolley cars, south-east of Leonida Bay.', ALL3,
     ['Gfinity places it off Vice-Dale County and the central coast; PowerPyx and Gaming.net list it under Mariana County.']),
    ('Underwater Hotel', 'landmarks', None, None, 'Offshore on the coastal reef line, south of Trolley Car Reefs.', ALL3,
     ['Gfinity places it off Vice-Dale County; PowerPyx and Gaming.net list it under Mariana County.']),
    ('Downed Private Jet', 'wrecks', 'Mile Zero Air Station', 'Mariana County', 'Offshore, south-west of Mile Zero Air Station.', ALL3, []),
    ('Freighter Wreck', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore east of Key Lento, in the Leonida Straits.', ALL3, []),
    ('Old Shipwreck', 'wrecks', 'Key Lento', 'Mariana County', "Offshore south-east of Key Lento, near Kenton's wrecks.", ALL3, []),
    ('Sailboat Wreck', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore east of northern Key Lento, towards the Vice-Dale border.', ALL3, []),
    ('Submerged Fishing Boat', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore east of Key Lento.', ALL3, []),
    ('Sunken Fighter Plane', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore north-east of Key Lento, east of southern Vice-Dale County.', ALL3, []),
    ('Sunken Fishing Vessel', 'wrecks', 'Key Lento', 'Mariana County', "South of Key Lento, between Kenton's wrecks.", ALL3, []),
    ('Sunken Helicopter', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore east of Key Lento, near the Freighter Wreck.', ALL3, []),
    ('Sunken Passenger Jet', 'wrecks', 'Key Lento', 'Mariana County', 'Deep water south-east of Key Lento.', ALL3, []),
    ('Sunken Yacht', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore east of Key Lento, off the southern Vice-Dale coast.', ALL3, []),
    ('Wrecked Galleon', 'wrecks', 'Mile Zero Air Station', 'Mariana County', 'Far south, near the bottom edge of the map below Mile Zero Air Station.', ALL3, []),
    ('Wrecked Sailing Ship', 'wrecks', 'Key Lento', 'Mariana County', 'Offshore east of Key Lento, in the Leonida Straits.', ALL3, []),
    ('Wrecked Submarine', 'wrecks', 'Key Lento', 'Mariana County', 'Deep offshore water south-east of Key Lento.', ALL3, []),
]
# PowerPyx files these under Mariana County although Gfinity only gives the
# nearby landmark; record that the county is PowerPyx's, not a consensus.
COUNTY_NOTE = 'County from PowerPyx and Gaming.net; Gfinity gives only the nearby landmark.'

def discovery_items():
    items = []
    for row in DISC:
        name, group, area, region, hint, srcs, conflicts = row[:7]
        related_set = row[7] if len(row) > 7 else None
        iid = 'ud-' + slug(name)
        spawn = {'id': f'{iid}--site', 'kind': 'primary', 'place': name, 'area': area, 'region': region, 'hint': hint,
                 'conditions': [], 'sources': [GF, PPU, GN], 'verifiedInGame': False, 'tags': DIVE, 'coords': None}
        if conflicts: spawn['conflicts'] = conflicts
        if related_set:
            spawn['sameAs'] = f'kt-{related_set}-' + slug(next(p for g, *_, pieces in SETS if g == related_set for p in pieces[:1])) + '--dive-site'
        ocio = name.endswith('del Ocio')
        item = {'id': iid, 'name': name, 'group': group, 'spoiler': False, 'sources': srcs, 'notes': [],
                'acquisition': ({'method': 'mission', 'text': 'Registered automatically when you dive here during Island Dreams.', 'sources': [P1, GF]} if ocio else
                                {'method': 'other', 'text': 'Dive to the site; it registers as a discovery when you reach it.',
                                 'requires': ['Scuba gear (on the back of some boats)'], 'sources': [PPU, GN]}),
                'spawns': [spawn]}
        if ocio:
            item['notes'] = ['Holds 10 gold doubloons for Kenton. Guides disagree on whether it is a treasure set; see the conflicts.']
        if related_set: item['related'] = [f'kentons-treasures/{related_set}']
        items.append(item)
    return items

DGROUPS = [
    ('burg', 'BURG facilities', 'Underwater facilities entered through a hatch below a yellow platform on the surface.'),
    ('kenton', "Kenton's wrecks", "The six Spanish wrecks tied to Kenton. Visiting registers the discovery; the treasures inside are tracked in Kenton's Treasures."),
    ('remains', 'Marine remains', 'Bones and carcasses on the seabed.'),
    ('landmarks', 'Landmarks and reefs', 'Sculptures, reefs and other built sites.'),
    ('wrecks', 'Wrecks and sunken vehicles', 'Ships, planes and other vehicles on the seabed.'),
]

discoveries = {
    'schema': 1, 'id': 'underwater-discoveries', 'revision': 1, 'updated': UPDATED, 'category': 'exploration',
    'title': 'Underwater Discoveries', 'shortTitle': 'Underwater discoveries',
    'description': 'Sunken sites that register when you dive to them: wrecks, BURG facilities, reefs and remains.',
    'kicker': 'Exploration', 'icon': 'dive', 'itemNoun': {'one': 'discovery', 'many': 'discoveries'},
    'locationNoun': {'one': 'site', 'many': 'sites'}, 'mapAction': 'Show site',
    'completion': {'label': 'Discovered', 'action': 'Mark discovered', 'undoAction': 'Mark not discovered'},
    'total': {'count': 33, 'status': 'reported',
              'note': 'Gfinity, PowerPyx and Gaming.net all list the same 33 sites. Guides report that all 33 count towards 100% completion. Not yet confirmed in-game for this app.'},
    'unlock': 'Diving opens in Chapter 1 with Island Dreams. Progress shows in the game under Collections › Exploration › Underwater Discoveries.',
    'availability': {'fromChapter': 1, 'untilChapter': None, 'missable': 'unknown',
                     'requires': ['Scuba gear'],
                     'note': 'No guide says whether any site can be missed.', 'sources': [GF, PPU]},
    'conflicts': [
        'Guides place a few sites in different counties; those sites show the disagreement and have no region.',
        "Bobcat Dive Site and Belpoint Strait hold Kenton's treasure but are not Underwater Discoveries (KeenGamer, Player.One, and PowerPyx's list of 33).",
        f'{COUNTY_NOTE} Exact positions are not published as data anywhere we can cite, so no site has a map marker yet.',
    ],
    'groups': [{'id': g, 'label': l, 'description': d} for g, l, d in DGROUPS],
    'sources': [SOURCES[k] for k in (GF, PPU, GN, KG, P1)],
    'items': discovery_items(),
}

assert len(kenton['items']) == 41 and len(discoveries['items']) == 33
for name, data in (('kentons-treasures', kenton), ('underwater-discoveries', discoveries)):
    (ROOT / 'src/data/collections' / f'{name}.json').write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')
print('wrote 41 treasures and 33 discoveries')
