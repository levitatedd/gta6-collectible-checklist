#!/usr/bin/env node
// One-off authoring helper kept for provenance (#27). Generates three
// collections from the research notes below:
//   src/data/collections/magazines-books-comics.json
//   src/data/collections/book-swaps.json
//   src/data/collections/style-magazines.json
//
//   node tools/magazines-books-comics-source.mjs <path to GTADB landmarks.json>
//
// The landmarks file is map/data/6/landmarks.json from github.com/rolux/gtadb.org
// at GTADB_COMMIT (CC BY 4.0). Every line below is our own summary of what the
// cited guides report (retrieved 2026-12-10). Nothing is checked in-game yet.
// Edit the JSON directly from now on; IDs are permanent (docs/catalog.md).
// Source IDs carry a suffix so they never collide with another collection's
// source of the same publisher (Settings › Sources lists them all together).
// Provenance and decisions: docs/collections/magazines-books-comics.md.
import { readFileSync, writeFileSync } from 'node:fs';

const GTADB_COMMIT = '12a297d7fabe492437eb124c4fb9388a9ca7b432';
const UPDATED = '2026-12-10';
const LANDMARKS = JSON.parse(readFileSync(process.argv[2], 'utf8'));

// A marker only where a cited spot names a place that matches a GTADB landmark.
function landmark(ref) {
  const row = LANDMARKS[ref];
  if (!row) throw new Error(`unknown GTADB landmark ${ref}`);
  const [name, [x, y]] = row;
  return { system: 'leonida-m', x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, precision: 'landmark', landmark: name, source: 'gtadb-landmarks', sourceRef: ref };
}

const slug = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// spot(key, kind, place, area, region, hint, conditions, sources, landmarkRef?, availability?)
function spawns(itemId, list) {
  return list.map(([key, kind, place, area, region, hint, conditions, sources, lm = null, availability = null]) => ({
    id: `${itemId}--${key}`, kind, place, area, region, hint, conditions, sources, verifiedInGame: false,
    ...(availability ? { availability } : {}),
    coords: lm ? landmark(lm) : null,
  }));
}

const GTADB = {
  id: 'gtadb-landmarks', publisher: 'GTADB', title: 'GTA VI Landmarks Data (CC BY 4.0)', url: 'https://map.gtadb.org', retrieved: UPDATED,
  license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  note: `Marker positions for named landmarks, from github.com/rolux/gtadb.org at ${GTADB_COMMIT.slice(0, 12)} (map/data/6/landmarks.json). Positions are the landmark, not the exact shelf or table.`,
};

const VC = 'Vice City', VB = 'Vice Beach', MAR = 'Mariana County', VD = 'Vice-Dale County', KEL = 'Kelly County', LEO = 'Leonard County', LUM = 'Lummox County';

// ---------------------------------------------------------------------------
// Magazines, Books & Comics: 27 titles. Reading any one copy of a title counts.
// ---------------------------------------------------------------------------
const PP = 'powerpyx-reading', WIKI = 'gtawiki-reading', FB = 'finalboss-reading', TDG = 'thedroidguy-reading', GB = 'gtaboss-reading', NIA = 'niadb-reading';

// Story copies: reachable only while the story gives access to the place.
const JASON = (sources) => ({ fromChapter: 1, untilChapter: 1, missable: 'permanent', note: 'This copy only. Other copies of the title stay available.', sources });
const MOTEL = (sources) => ({ fromChapter: 2, untilChapter: 2, missable: 'unknown', note: 'Guides say to read it before checking out; one guide says the motel can be revisited later.', sources });
const BAYSIDE = (sources) => ({ fromChapter: 3, untilChapter: 3, missable: 'permanent', note: 'This copy only. Other copies of the title stay available.', sources });
const JASON_COND = ['Only during Chapter 1. Other copies of this title stay available.'];

const mbcItems = [];
function mbc(name, group, sources, spots, { subtitle = null, notes = [], conflicts = null } = {}) {
  const id = `mbc-${slug(name)}`;
  mbcItems.push({
    id, name, subtitle, group, spoiler: false, sources, notes,
    acquisition: { method: 'pickup', text: 'Examine a copy and read it. Any one copy counts; extra copies add nothing.', sources: [PP, GB] },
    availability: { fromChapter: null, untilChapter: null, missable: 'no', note: 'Copies tied to story places go away with their chapter, but every title has copies elsewhere.', sources: [PP] },
    ...(conflicts ? { conflicts } : {}),
    spawns: spawns(id, spots),
  });
}

mbc('Orca: A Whole Different Animal', 'books', [PP, WIKI, FB, TDG, NIA], [
  ['chickys-tiki-bar', 'primary', "Chicky's Tiki Bar", 'Southwind', MAR, 'On a table at the bar.', [], [PP]],
  ['jasons-house', 'alternate', "Jason's House", 'Key Lento', MAR, 'Living room, by the window.', JASON_COND, [FB, TDG, NIA, WIKI], 'L266', JASON([FB, TDG])],
]);
mbc('Remote Strike: A Modern Military Memoir', 'books', [PP, WIKI, FB, TDG, NIA], [
  ['southwind-dock', 'primary', 'Dock building near Chicky\'s Tiki Bar', 'Southwind', MAR, 'Building on the dock northeast of the bar; table on the lower deck.', [], [PP]],
  ['ajax-gym', 'alternate', 'Ajax Gym trauma room', 'Vice Beach', VB, 'In the trauma room at the gym.', ['Reachable once Lucia has access to the gym (reported from Chapter 4).'], [FB, TDG, WIKI], 'L1869', { fromChapter: 4, untilChapter: null, missable: 'unknown', sources: [FB, TDG] }],
]);
mbc('Dicked Down in Deep Space', 'books', [PP, WIKI, FB, NIA], [
  ['coastal-auto-care', 'primary', 'House east of Coastal Auto Care', 'Key Lento', MAR, 'On a table in the front yard.', [], [PP]],
  ['lost-vista-trailers', 'alternate', 'Lost Vista trailers', 'Port Gellhorn', KEL, 'Trailer park northwest of the Port Gellhorn station garage.', [], [FB]],
], { subtitle: 'An Alien Love Saga' });
mbc('RX Men', 'comics', [PP, WIKI, TDG], [
  ['247-key-lento', 'primary', '247 Supermarket', 'Key Lento', MAR, 'Magazine rack inside the store.', [], [PP, FB], 'L341'],
], { subtitle: 'Paging Dr. Placebo!' });
mbc('Off the Hook', 'magazines', [PP, WIKI, FB, TDG, GB, NIA], [
  ['247-key-lento', 'primary', '247 Supermarket', 'Key Lento', MAR, 'Magazine rack inside the store.', [], [PP], 'L341'],
  ['jasons-house', 'alternate', "Jason's House", 'Key Lento', MAR, 'Workbench in the workshop under the stilt house.', JASON_COND, [FB, TDG, NIA, GB], 'L266', JASON([FB, TDG])],
  ['billies-gift-shop', 'alternate', "Billie's Key Lento Gift Shop", 'Key Lento', MAR, 'Inside the gift shop.', [], [GB], 'L1186'],
  ['wasteland-off-road', 'alternate', 'Wasteland Off-Road', 'Port Gellhorn', KEL, 'At the off-road shop.', [], [GB]],
], { subtitle: 'Fishing magazine' });
mbc('¡Bombazo!', 'magazines', [PP, WIKI, FB, TDG, GB], [
  ['247-hamlet', 'primary', '247 store, Hamlet', 'Hamlet', VD, 'Magazine rack inside the store.', [], [PP, WIKI]],
  ['ron-stop-n-snack', 'alternate', "Ron Stop'n'Snack", 'Washington Beach', VB, 'Magazine rack.', [], [FB]],
  ['euroform-automotive', 'alternate', 'Euroform Automotive', 'Little Cuba', VC, 'Inside the dealership.', [], [GB], 'L1369'],
  ['zekes-gadgets', 'alternate', 'Zekes Gadgets', 'Hamlet', VD, 'Inside the shop.', [], [GB], 'L5102'],
  ['quick-buck', 'alternate', 'Quick Buck', 'La Perle', VC, 'Inside the shop.', [], [GB]],
]);
mbc('Special Friends Force', 'comics', [PP, WIKI, FB], [
  ['247-hamlet', 'primary', '247 store, Hamlet', 'Hamlet', VD, 'Magazine rack inside the store.', [], [PP]],
  ['xero-food-mart-la-perle', 'alternate', 'Xero Food Mart', 'La Perle', VC, 'Magazine rack.', [], [FB]],
]);
mbc('Body Copy', 'magazines', [PP, WIKI, FB, TDG, GB, NIA], [
  ['247-hamlet', 'primary', '247 store, Hamlet', 'Hamlet', VD, 'Magazine rack inside the store.', [], [PP]],
  ['jasons-house', 'alternate', "Jason's House", 'Key Lento', MAR, 'Back deck, next to the weights.', JASON_COND, [FB, TDG, NIA, GB], 'L266', JASON([FB, TDG])],
  ['ajax-gym', 'alternate', 'Ajax Gym', 'Vice Beach', VB, 'Inside the gym.', [], [GB], 'L1869'],
  ['zenith', 'alternate', 'Zenith', null, VC, 'Reported at a place called Zenith.', [], [GB]],
], { subtitle: 'Bodybuilding magazine' });
mbc('Law & Litigation in Leonida', 'books', [PP, WIKI], [
  ['hamlet-apartment', 'primary', "Apartments west of Mariana's Cafeteria", 'Hamlet', VD, 'Middle building, second floor, left-hand apartment. Break in; the book is on a table just inside.', ['The apartment door has to be broken open.'], [PP], 'L5100'],
]);
mbc('Two Pricks in the Bush', 'books', [PP, WIKI, FB, TDG], [
  ['capri-house', 'primary', 'House on the northwest road', 'Capri', MAR, 'Upstairs, right-hand bedroom, on the bed.', ['The people inside turn hostile when you enter; you can knock them out.'], [PP]],
  ['bayside-apartment', 'alternate', 'Bayside apartment', 'Bayside', VC, 'Table in front of the TV.', ['Only until the end of Chapter 3. Other copies stay available.'], [FB, TDG, WIKI], null, BAYSIDE([FB, TDG, WIKI])],
]);
mbc('Drive Shaft', 'magazines', [PP, WIKI, GB], [
  ['xero-food-mart-southside', 'primary', 'Xero Food Mart', 'Southside', VC, 'Magazine rack.', [], [PP]],
  ['draper-island-station', 'alternate', 'Draper Island station', 'Draper Island', KEL, 'At the station.', [], [GB]],
  ['cell-phone-zone', 'alternate', 'Cell Phone Zone', null, VC, 'Inside the phone shop.', [], [GB]],
], { subtitle: 'Car magazine' });
mbc('Pêche', 'magazines', [PP, WIKI, TDG, GB], [
  ['xero-food-mart-southside', 'primary', 'Xero Food Mart', 'Southside', VC, 'Magazine rack.', [], [PP]],
  ['marbles-key-lento', 'alternate', 'Marbles', 'Key Lento', MAR, 'Upstairs bedroom, on the bed.', [], [GB]],
  ['peacock-estates', 'alternate', 'Peacock Estates', null, VC, 'Reported in this area.', [], [GB]],
  ['xero-gas-buckskin-swamp', 'alternate', 'Xero Gas', 'Buckskin Swamp', KEL, 'At the gas station.', [], [GB]],
]);
mbc('High Rollerz', 'magazines', [PP, WIKI, FB, TDG, GB], [
  ['tequesta-retreat-gazebo', 'primary', 'Gazebo at Tequesta Retreat', 'Tequesta Retreat', VC, 'North tip of the island, on a table under the gazebo.', [], [PP]],
  ['jack-of-hearts', 'alternate', 'Jack of Hearts', 'Crosstown', VC, 'Upstairs corridor near the recording studios.', [], [FB, TDG, GB], 'L172'],
  ['tides-bar', 'alternate', 'Tides Bar', null, VC, 'Inside the bar.', [], [GB]],
  ['waxman-ferry', 'alternate', 'Near the Waxman Island ferry terminal', null, VC, 'Close to the ferry terminal.', [], [GB]],
]);
mbc('Passion B.C.', 'books', [PP, WIKI, FB, TDG], [
  ['little-cuba-motel', 'primary', 'Motel east of Fast Cash', 'Little Cuba', VC, 'Second-floor room, on a table.', [], [PP, WIKI]],
  ['bayside-apartment', 'alternate', 'Bayside apartment', 'Bayside', VC, 'In the bathroom, by the tub.', ['Only until the end of Chapter 3. Other copies stay available.'], [FB, TDG, WIKI], null, BAYSIDE([FB, TDG, WIKI])],
]);
mbc('Ratface', 'comics', [PP, WIKI, FB, TDG], [
  ['ron-stop-n-snack-little-cuba', 'primary', "Ron Stop'n'Snack", 'Little Cuba', VC, 'Magazine rack.', [], [PP, WIKI]],
  ['xero-food-mart-la-perle', 'alternate', 'Xero Food Mart', 'La Perle', VC, 'Magazine rack.', [], [FB]],
], { subtitle: 'Legends of Ratface: Vermin Vigilante' });
mbc('Ashes of Glory', 'books', [PP, WIKI, FB, TDG, NIA], [
  ['la-perle-house', 'primary', "House north of Tyrone's apartment", 'La Perle', VC, 'On the kitchen table.', [], [PP]],
  ['jasons-house', 'alternate', "Jason's House", 'Key Lento', MAR, 'Bedroom, beside the bed.', JASON_COND, [FB, TDG, NIA, WIKI], 'L266', JASON([FB, TDG])],
]);
mbc('Lights, Camera, Affirmative Action', 'books', [PP, WIKI, FB, TDG], [
  ['stockyard-office', 'primary', 'Building next to Stockyard Speedshop', 'Stockyard', VC, 'Between the Lot6 bar and the Speedshop; table in the central office.', [], [PP], 'L2402'],
  ['pegassi-penthouse', 'alternate', 'Pegassi Residences penthouse', 'Tequesta Retreat', VC, 'Third level of the penthouse, on a table.', ['Only while the story takes you there (reported in Chapter 5).'], [FB], null, { fromChapter: 5, untilChapter: null, missable: 'unknown', sources: [FB] }],
]);
mbc('Children of Wizard Wang', 'books', [PP, WIKI, FB, TDG], [
  ['dr-froogal', 'primary', 'Dr Froogal', 'Stockyard', VC, 'Clothing store; table in the back area.', [], [PP, WIKI]],
  ['starlet-motel', 'alternate', 'Starlet Motel', 'Port Gellhorn', KEL, 'Kitchen and cafeteria area.', ['Chapter 2: read it before you check out.'], [FB, TDG], 'L304', MOTEL([FB, TDG])],
]);
mbc('Lethal By Design', 'books', [PP, WIKI, FB, TDG, NIA], [
  ['ocean-beach-apartment', 'primary', 'Apartment block on the north side of the park', 'Ocean Beach', VB, 'Square building southwest of WHS; third-floor northeast apartment, in the bedroom.', [], [PP]],
  ['jasons-house', 'alternate', "Jason's House", 'Key Lento', MAR, 'Living room table.', JASON_COND, [FB, TDG, NIA, WIKI], 'L266', JASON([FB, TDG])],
], { subtitle: 'A Liberty City Memoir' });
mbc('Endowed', 'magazines', [PP, WIKI, GB], [
  ['leaf-links-house', 'primary', 'Northernmost house', 'Leaf Links', VB, 'Back of the house, on the couch by the pool.', ['A guard is posted; get in and out quickly.'], [PP]],
  ['rialto-islands', 'alternate', 'Rialto Islands', 'Rialto Islands', VB, 'Reported in this area.', [], [GB]],
  ['waning-sands-pay-n-spray', 'alternate', "Near the Pay 'n' Spray", 'Waning Sands', LEO, 'Close to the spray shop.', [], [GB]],
  ['washington-beach-xero', 'alternate', 'Near Xero Gas', 'Washington Beach', VB, 'Close to the gas station.', [], [GB]],
]);
mbc('Help Me Help You Help Me', 'books', [PP, WIKI, FB, TDG, NIA], [
  ['belville-house', 'primary', 'House north of Peewees', 'Belville', LEO, "Living room of the house just right of Andy's.", [], [PP, WIKI], 'L3873'],
  ['starlet-motel', 'alternate', 'Starlet Motel', 'Port Gellhorn', KEL, 'In reception.', ['Chapter 2: read it before you check out.'], [FB, TDG], 'L304', MOTEL([FB, TDG])],
], { subtitle: 'The Pyramid of Success' });
mbc('The Johnsons', 'comics', [PP, WIKI, FB, TDG], [
  ['alpha-gas', 'primary', 'Alpha gas station store', 'Gellhorn', KEL, 'Magazine rack, northeast of the Starlet Motel.', [], [PP, FB], 'L308'],
], { subtitle: 'Halloween Special' });
mbc('11:59', 'magazines', [PP, WIKI, GB, NIA], [
  ['eager-beaver-express', 'primary', 'Eager Beaver Express', 'Port Gellhorn', KEL, 'Magazine rack.', [], [PP, WIKI], 'L91'],
  ['a-roamer-wild-coffee', 'alternate', 'A-Roamer Wild Coffee', 'Mount Kalaga National Park', LUM, 'At the coffee stand.', [], [GB]],
  ['peacock-bay-marina', 'alternate', 'Near Peacock Bay Marina', 'Peacock Bay', VC, 'Close to the marina.', [], [GB]],
], { subtitle: 'Survivalist Culture' });
mbc('Foiled', 'magazines', [PP, WIKI, FB, TDG, GB, NIA], [
  ['eager-beaver-express', 'primary', 'Eager Beaver Express', 'Port Gellhorn', KEL, 'Magazine rack.', [], [PP, WIKI], 'L91'],
  ['belville-garage', 'alternate', 'Garage west of Andy\'s house', 'Belville', LEO, 'Northern row; break into the garage, on the bed.', ['The garage has to be broken open.'], [FB]],
  ['gullet-marsh-compound', 'alternate', 'Fishing compound west of Gullet Marsh', 'Gullet Marsh', MAR, 'Reported by one guide.', [], [TDG]],
  ['belville-police', 'alternate', 'Belville Police Station', 'Belville', LEO, 'Inside the station.', [], [GB]],
], { conflicts: ['Guides place Foiled in different spots; each spot lists the guides that report it.'] });
mbc('Manly Gaze', 'magazines', [PP, WIKI, GB, NIA], [
  ['scrumpys-orchard', 'primary', "Farmer Scrumpy's Apple Orchard", 'Manifest Canyon', KEL, 'Climb the tractor to reach the open back door of the main building; on a barrel.', [], [PP, GB]],
]);
mbc("The Cowboy's Prayer Is to Die Young", 'books', [PP, WIKI, FB, TDG, NIA], [
  ['jacobs-tavern', 'primary', "Jacob's Tavern", 'Millport', LUM, 'On a table in the bar.', [], [PP], 'L3398'],
  ['moreau-taco-bomb', 'alternate', 'Building north of Taco Bomb', 'Moreau', LUM, 'Unmarked building north of the West Kalaga Taco Bomb.', [], [FB]],
  ['grayson-motel', 'alternate', 'Grayson Motel', 'Moreau', LUM, 'In reception.', [], [TDG]],
], { conflicts: ['Guides place this book in different spots; each spot lists the guides that report it.'] });
mbc('Trigger Happy', 'magazines', [PP, WIKI, GB, NIA], [
  ['millport-logging-camp', 'primary', 'Logging camp north of Millport', 'Millport', LUM, 'Small construction office; on the counter.', [], [PP]],
  ['pollo-diablo-millport', 'alternate', 'Pollo Diablo', 'Millport', LUM, 'At the restaurant.', [], [GB]],
  ['key-lento-police', 'alternate', 'Key Lento Police Station', 'Key Lento', MAR, 'Inside the station.', [], [GB]],
  ['port-gellhorn-house', 'alternate', 'House on the west side', 'Port Gellhorn', KEL, 'On a floral couch.', [], [GB]],
], { subtitle: 'Gun magazine' });

const mbcCollection = {
  schema: 1, id: 'magazines-books-comics', revision: 1, updated: UPDATED, category: 'reading',
  title: 'Magazines, Books & Comics', shortTitle: 'Reading', icon: 'book', kicker: 'Reading collection', mapAction: 'Show copy',
  description: 'Titles to read. Each title counts once, and any one copy of it is enough. Copies in story places only stay while the story gives you access; every title has other copies too.',
  itemNoun: { one: 'title', many: 'titles' },
  locationNoun: { one: 'copy', many: 'copies' },
  completion: { label: 'Read', action: 'Mark read', undoAction: 'Mark not read' },
  total: { count: 27, status: 'reported', note: 'Guides agree on 27 titles. Not yet confirmed in-game for this app. The game shows only a count, not which titles you have read.' },
  conflicts: [
    'Guides list different copies for many titles. Each copy lists the guides that report it; copies reported by only one guide are marked as such.',
    'Some pages give larger totals (one says 48) by counting copies or other printed items such as brochures and logbooks. Those do not count towards the 27.',
  ],
  unlock: 'One guide says the category opens after the mission "Gone Fishing". Progress shows in the game under Collections › Exploration, as a count only.',
  groups: [
    { id: 'magazines', label: 'Magazines', description: 'On racks in stores and gas stations, and around homes.' },
    { id: 'books', label: 'Books', description: 'Mostly inside homes, offices and bars.' },
    { id: 'comics', label: 'Comics', description: 'On store magazine racks.' },
  ],
  sources: [
    { id: PP, publisher: 'PowerPyx', title: 'GTA 6 All Magazines, Books & Comics Locations', url: 'https://powerpyx.com/gta-6-all-magazines-books-comics-locations', retrieved: UPDATED, note: 'The only guide we found that places all 27 titles. Says every title can still be found elsewhere after story events.' },
    { id: WIKI, publisher: 'gta.wiki', title: 'Magazines, Books & Comics', url: 'https://gta.wiki/w/Magazines%2C_Books_%26_Comics', retrieved: UPDATED, note: 'Community wiki. Used for titles, types and story copies.' },
    { id: FB, publisher: 'Final Boss', title: 'GTA 6 Books, Magazines and Comics: Pickup Route and All 7 Book Swaps', url: 'https://finalboss.io/gta-6-magazine-book-comic-locations', retrieved: UPDATED },
    { id: TDG, publisher: 'The Droid Guy', title: 'GTA 6 Magazines, Books And Comics: How Many You Need', url: 'https://thedroidguy.com/gta-6-magazines-books-comics-locations-1295275', retrieved: UPDATED },
    { id: GB, publisher: 'GTABoss', title: 'GTA 6 Collectibles: Magazines, Books & Comics', url: 'https://www.gtaboss.gg/gta-6/collectibles/magazines-books-comics', retrieved: UPDATED, note: 'Lists extra copies by place name only. States the 30 of 34 requirement for 100%.' },
    { id: NIA, publisher: 'NiaDB', title: 'GTA 6 Magazines, Books & Comics', url: 'https://meowdb.com/gta6/collectibles/magazines', retrieved: UPDATED, note: "Used for titles and the Jason's House copies. NiaDB asks for a credit link when its data is used.", credit: true },
    GTADB,
  ],
  items: mbcItems,
};

// ---------------------------------------------------------------------------
// Book Swaps: 7 little libraries, each with one "pick your path" book.
// ---------------------------------------------------------------------------
const GG = 'gamesgg-swaps', HTR = 'holdtoreset-swaps', PPS = 'powerpyx-swaps', WIKIS = 'gtawiki-swaps', FBS = 'finalboss-swaps';
const SWAP_SPOT = [GG, HTR, PPS, FBS];
const swapItems = [];
function swap(name, genre, area, region, place, hint, extra = {}) {
  const id = `bs-${slug(name)}`;
  swapItems.push({
    id, name, subtitle: `${genre} · Pick Your Path`, group: undefined, spoiler: false, sources: [GG, HTR, PPS, WIKIS, FBS], notes: [],
    acquisition: { method: 'swap', text: 'Open the little library, take the book out, read or skip through it, then put it back. Putting it back is what counts. You do not need a book of your own.', sources: [HTR, GG] },
    ...extra,
    spawns: spawns(id, [[slug(area), 'primary', place, area, region, hint, [], SWAP_SPOT]]),
  });
}
swap("The Wizard's Ruin: Loud Clap of the Night", 'Fantasy', 'Watson Bay', MAR, 'White house at Beaumont Ave and Longship Dr', 'In the mailbox-style box outside the house.',
  { conflicts: ['gta.wiki spells the subtitle "Loud Clap of Night".'] });
swap('Killer Prom', 'Horror', 'Key Lento', MAR, 'Dolphin Drive, northeast Key Lento', 'Turtle-shaped box by the road, outside a blue house.');
swap('Thighlander: A Tale of True Scotsmen', 'Romance', 'Southside', VC, 'SW 3rd Ave and SW 12th Ave', 'Around the corner from a red house.',
  { conflicts: ['gta.wiki gives the title as "Thighlander: Tale of a True Scotsman".'] });
swap('Goodnight, Dollface, Goodnight', 'Mystery', 'Vespucci Island', VB, 'Neptune Cir and Rialto Cswy', 'Lighthouse-shaped box in front of the villa, middle of the island.');
swap('Outback Gas Junkie', 'Survival', 'Waning Sands', LEO, 'Mamey Cir', 'Mushroom-shaped box outside a cream-coloured house in the southern suburb.');
swap('Humanity vs Space', 'Sci-fi', 'Ambrosia', KEL, 'Reservoir St, by Lake Leonida', 'Boat-shaped box beside two trees on the southwest shore.');
swap('Badlands Revenge: Ride Like Hell', 'Western', 'Capri', MAR, 'Fortuna St and Viola St', 'Casket-shaped box in front of the Halloween house, downtown.');
for (const it of swapItems) delete it.group;

const swapCollection = {
  schema: 1, id: 'book-swaps', revision: 1, updated: UPDATED, category: 'reading',
  title: 'Book Swaps', shortTitle: 'Book swaps', icon: 'book', kicker: 'Reading collection', mapAction: 'Show book swap',
  description: 'Little libraries around Leonida, each holding one "pick your path" book by H. C. Griggs. Read it and put it back.',
  itemNoun: { one: 'book swap', many: 'book swaps' },
  completion: { label: 'Read', action: 'Mark read', undoAction: 'Mark not read' },
  total: { count: 7, status: 'reported', note: 'Five guides agree on all seven. Not yet confirmed in-game for this app.' },
  conflicts: ['None of the swap corners matches a GTADB landmark, so the swaps have no map markers yet. Use the street corners in each hint.'],
  unlock: 'One guide says book swaps open after the mission "Gone Fishing". Progress shows in the game under Collections › Exploration › Book Swaps, as a count only.',
  sources: [
    { id: GG, publisher: 'games.gg', title: 'Grand Theft Auto 6 Book Swap Locations: All 7 Little Libraries', url: 'https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-book-swap-locations-all-7-little-libraries/', retrieved: UPDATED, note: 'States that 30 of the 34 reading items are needed for 100%.' },
    { id: HTR, publisher: 'Hold To Reset', title: 'Where to Find All 7 Book Swaps in GTA 6', url: 'https://holdtoreset.com/where-to-find-all-7-book-swaps-in-gta-6/', retrieved: UPDATED, note: 'Describes how a swap is completed and the 30 of 34 requirement.' },
    { id: PPS, publisher: 'PowerPyx', title: 'GTA 6 All Book Swap Locations', url: 'https://www.powerpyx.com/?p=374114', retrieved: UPDATED, note: 'Town for each swap.' },
    { id: WIKIS, publisher: 'gta.wiki', title: 'Book Swaps', url: 'https://gta.wiki/w/Book_Swaps', retrieved: UPDATED, note: 'Titles, genres and author. The wiki marks its location section as unfinished.' },
    { id: FBS, publisher: 'Final Boss', title: 'GTA 6 Books, Magazines and Comics: Pickup Route and All 7 Book Swaps', url: 'https://finalboss.io/gta-6-magazine-book-comic-locations', retrieved: UPDATED },
  ],
  items: swapItems,
};

// ---------------------------------------------------------------------------
// Style magazines: scanned with the WAiNK app to unlock salon styles.
// Tattoo magazines are left out until their count is settled (sources: 17 vs 12).
// ---------------------------------------------------------------------------
const PSQ = 'pushsquare-styles', KG = 'keengamer-styles';
const BOTH = [PSQ, KG];
const styleItems = [];
function style(name, kind, character, area, region, place, hint, { lm = null, conditions = [], availability = null } = {}) {
  const id = `sty-${slug(name)}`;
  styleItems.push({
    id, name, subtitle: `${kind} style`, group: character, character, spoiler: false, sources: BOTH, notes: [],
    acquisition: { method: 'scan', text: `Hold Up on the d-pad to open the WAiNK scanner and scan the magazine. Then pick the style at a hair and beauty salon as ${character === 'jason' ? 'Jason' : 'Lucia'}; scanning alone does not change your look.`, sources: BOTH },
    spawns: spawns(id, [[slug(place), 'primary', place, area, region, hint, conditions, BOTH, lm, availability]]),
  });
}
// Jason (13)
style('Red Braided Cornrows Top Knot', 'Hair', 'jason', 'Key Lento', MAR, 'Octagonal waterfront building, Dolphin Drive', 'Rooftop terrace by the sun loungers; reach it by the outside stairs.', { conditions: ['The roof is off-limits; expect a wanted level.'] });
style('Square Goatee', 'Beard', 'jason', 'Key Lento', MAR, 'Trailer east of The Rusty Anchor', 'On the bed in the bedroom.', { lm: 'L325' });
style('Platinum Undercut Mullet', 'Hair', 'jason', 'Port Gellhorn', KEL, 'Stilt beach house off Ignatius Road', 'Far end of the porch, by the loungers.');
style('Van Dyke', 'Beard', 'jason', 'Decor District', VC, 'Decor Plaza', 'By the fountains at the top of the spiral staircase.');
style('Rainbow Leopard Buzz Cut', 'Hair', 'jason', 'Bayside', VC, 'Waterfront park on Delphino Cir', 'At the outdoor chess tables.');
style('Hipster Mustache', 'Beard', 'jason', 'Tequesta', VC, 'Eternity Apartments terrace', 'Building beside the police station; take the lift to the terrace.');
style('Green & Red Shards Buzz Cut', 'Hair', 'jason', 'Southside', VC, "Alley beside Mrs. B's", 'Up the metal stairs to the service corridor, at the seating area.');
style('Light Blonde Wavy Spikes', 'Hair', 'jason', 'Catalan Key', VC, 'Waterfront mansion, Ocean Sound Road', 'Sun lounger by the pool in the back garden.');
style('Lumberjack', 'Beard', 'jason', 'Balsero', VC, 'Trailer on NW 22nd Place', 'On the sofa in the living room.');
style('Rose Buzz Cut', 'Hair', 'jason', 'Balsero', VC, 'Small house on NW 26th Street', 'Coffee table by the TV.');
style('Mutton Chops', 'Beard', 'jason', 'Watson Bay', MAR, 'Plaza Island Motel reception', 'Table just right of the desk.', { lm: 'L3587' });
style('Cowboy Horseshoe Mustache', 'Beard', 'jason', 'Watson Bay', MAR, 'Waterfront house on Kingston Road', 'Chair in the back bedroom.');
style('Blonde-Brown Side Part Curtains', 'Hair', 'jason', 'Ocean Beach', VB, 'The Emerald Hotel roof pool', 'Far end of the pool, by the loungers.');
// Lucia (15)
style('Sunset Blush', 'Makeup', 'lucia', 'Key Lento', MAR, 'House on Sunset Drive past the Christmas House', 'Upstairs, on the bed.');
style('Pop Star', 'Makeup', 'lucia', 'Abismo Key State Park', MAR, 'Building east of the car park', 'Water side, by the "Staff Only" door.');
style('Smoky Blue', 'Makeup', 'lucia', 'Port Gellhorn', KEL, 'Easy Inn Motel pool', 'On the ground by the pool loungers.', { lm: 'L309' });
style('Lilac-Brown 90s Beachy Waves', 'Hair', 'lucia', 'Port Gellhorn', KEL, 'Starlet Motel, drained pool', 'Beside the chairs on the southeast side of the empty pool.', { lm: 'L304', availability: { fromChapter: null, untilChapter: null, missable: 'temporary', note: 'Easy to miss during Chapter 2; you can come back to the motel later.', sources: [KG] } });
style('Diamond Adorned Pink Cat Eye', 'Makeup', 'lucia', 'Belville', LEO, 'House of mannequins northwest of Peewees', 'Living room table; go in from the back.', { lm: 'L3873' });
style('Floral Bun & Wavy Framing', 'Hair', 'lucia', 'Decor District', VC, 'Studio behind the horse mural on NE 6th Avenue', 'Through the garage door; on the floor by the studio light.');
style('Tiger Eyes', 'Makeup', 'lucia', 'Stockyard', VC, 'Lot6 building', 'Climb the crates to the roof; table in the upstairs office.');
style('Rose High Twin Buns', 'Hair', 'lucia', 'La Perle', VC, 'Apartment 5, Mirimar Dr', 'Ground floor near Drip Drops; by the bed at the back.');
style('Pixie Cut', 'Hair', 'lucia', 'Washington Beach', VB, 'Albany Hotel roof', 'Up two ladders, then drop to the terrace by the hot tub.', { lm: 'L13', conditions: ['Needs a climb across the roof.'] });
style('Gothic Garnet', 'Makeup', 'lucia', 'Hamlet', VD, 'Building opposite the police station, Palmetto Avenue', 'In through the garage; storage room.');
style('Ear Web Buzz Cut', 'Hair', 'lucia', 'Hamlet', VD, 'House west of Righto Cash & Carry', 'Coffee table in the living room.');
style('Spiky Bun & Framing', 'Hair', 'lucia', 'Ocean Beach', VB, 'Annabelle Hotel roof', 'Service entrance on Thompson Avenue, lift to the roof; counter by the jacuzzi.', { lm: 'L123' });
style('Orange-Purple Neon Cat Eye', 'Makeup', 'lucia', 'Ocean Beach', VB, 'Luxx Artemis Heights penthouse', 'East lift to the penthouse; terrace counter by the outdoor kitchen.');
style('80s Pop Shimmer', 'Makeup', 'lucia', 'Balsero', VC, 'Long green warehouse on NW 17th Street', 'Desk in the back office.');
style('High Bun & MyMy Clip', 'Hair', 'lucia', 'Capri', MAR, 'Waterfront mansion, Coconut Cove Court', 'Top-floor lounge, by the window.');

const styleCollection = {
  schema: 1, id: 'style-magazines', revision: 1, updated: UPDATED, category: 'styles',
  title: 'Style Magazines', shortTitle: 'Style magazines', icon: 'book', kicker: 'Discovered styles', mapAction: 'Show magazine',
  description: 'Magazines you scan with the WAiNK app to unlock hair, beard and makeup styles at salons. Tattoo magazines are not listed yet.',
  itemNoun: { one: 'magazine', many: 'magazines' },
  completion: { label: 'Scanned', action: 'Mark scanned', undoAction: 'Mark not scanned' },
  total: { count: 28, status: 'reported', note: 'Two guides agree on 13 for Jason and 15 for Lucia. The game\'s Discovered Styles count is larger (it includes tattoos and possibly other styles), so this is not that total.' },
  conflicts: [
    'Tattoo magazines are left out for now: guides disagree on how many there are (17 or 12).',
    'One guide gives Jason 7 hair and 6 beard styles; the style names suggest 6 hair and 7 beard.',
  ],
  unlock: 'Progress shows in the game under Collections › Exploration › Discovered Styles, as a count only. Check a salon to see which styles you have.',
  groups: [
    { id: 'jason', label: 'Jason', description: 'Hair and beard styles.' },
    { id: 'lucia', label: 'Lucia', description: 'Hair and makeup styles.' },
  ],
  sources: [
    { id: PSQ, publisher: 'Push Square', title: 'GTA 6: All Magazine Style Locations', url: 'https://www.pushsquare.com/guides/gta-6-magazine-style-locations', retrieved: UPDATED, note: 'Also lists tattoo magazines (17), not used yet.' },
    { id: KG, publisher: 'KeenGamer', title: 'GTA 6: All Magazine Style Locations', url: 'https://www.keengamer.com/articles/guides/gta-6-all-magazine-style-locations/', retrieved: UPDATED },
    GTADB,
  ],
  items: styleItems,
};

for (const c of [mbcCollection, swapCollection, styleCollection]) {
  for (const it of c.items) if (it.subtitle === null) delete it.subtitle;
  writeFileSync(new URL(`../src/data/collections/${c.id}.json`, import.meta.url), `${JSON.stringify(c, null, 1)}\n`);
  console.log(`${c.id}: ${c.items.length} items, ${c.items.reduce((n, it) => n + it.spawns.length, 0)} locations, ${c.items.flatMap((it) => it.spawns).filter((s) => s.coords).length} with markers`);
}
