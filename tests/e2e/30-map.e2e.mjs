export const title = 'Interactive map';

import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

// Counts come from the shipped catalog, so adding a collection doesn't break these checks.
const { collections } = loadCatalogFiles();
const spawns = Object.values(collections).flatMap((c) => c.items.flatMap((it) => it.spawns));
const MAPPED = spawns.filter((s) => s.coords).length;
const TOTAL = spawns.length;
const SPOT = '.leaflet-marker-icon[data-spot]';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets, origin }) {
  const page = await newPage({ width: 402, scale: 2, hash: '#/map' });
  await page.waitForSelector(SPOT);
  await page.waitForFunction(() => document.querySelectorAll('.leaflet-tile-loaded').length > 3, null, { timeout: 15000 });
  check('Map tab is in the bottom navigation and current', (await page.getAttribute('.tab[data-tab="map"]', 'aria-current')) === 'page');
  check('base map tiles load from this site', (await page.$$eval('.leaflet-tile-loaded', (t) => t.every((i) => i.src.startsWith(location.origin + '/tiles/')))));
  const count = await page.$$eval(SPOT, (m) => m.length);
  check('one marker per spot with a sourced position, none invented', count === MAPPED, `${count}`);
  check('status explains how many spots have positions', (await page.textContent('.map-status')).includes(`${MAPPED} of ${TOTAL}`));
  check('attribution credits GTADB (CC BY 4.0) and Rockstar', /GTADB.*CC BY 4\.0.*Rockstar/.test(await page.textContent('.leaflet-control-attribution')));
  check('map: no horizontal overflow', await noHorizontalOverflow(page));
  const small = await smallTargets(page, '.view-map button, .leaflet-bar a, .leaflet-marker-icon');
  check('map controls and markers are at least 44px', small.length === 0, small.slice(0, 5).join(', '));
  await shot(page, 'phone-402-map');

  // Zoom and pan.
  const z0 = await page.evaluate(() => document.querySelector('.leaflet-proxy')?.style.transform || '');
  await page.click('.leaflet-control-zoom-in');
  await page.waitForTimeout(400);
  check('zoom in changes the zoom level', (await page.evaluate(() => document.querySelector('.leaflet-proxy')?.style.transform || '')) !== z0);
  const before = await page.$eval('.leaflet-map-pane', (el) => el.style.transform);
  const box = await page.$eval('.map-canvas', (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(box.x, box.y);
  await page.mouse.down();
  await page.mouse.move(box.x - 80, box.y - 60, { steps: 6 });
  await page.mouse.up();
  check('dragging pans the map', (await page.$eval('.leaflet-map-pane', (el) => el.style.transform)) !== before);

  // Tap a marker: card with car, spot, sources count and completion.
  await page.goto(`${origin}/#/map?spot=rwl-bravado-banshee--sunrise-premium-autos`);
  await page.waitForSelector('.map-card:not([hidden])');
  check('a spot link focuses the marker and shows its card', (await page.textContent('.map-card')).includes('Banshee') && (await page.textContent('.map-card')).includes('Sunrise Premium Autos'));
  check('card says the marker is approximate, without the landmark sentence', (await page.textContent('.map-card .map-action-note')).trim() === 'Approx. location' && !(await page.textContent('.map-card')).includes('is nearby'));
  await shot(page, 'phone-402-map-card');
  await page.click('.map-card .btn-done');
  check('marking delivered on the map updates the marker', (await page.$$eval('.pin-done', (p) => p.length)) >= 1);
  await page.click('.tab[data-tab="checklist"]');
  await page.click('.collection-card[data-collection="randys-wish-list"]');
  await page.waitForSelector('.view-collection .item');
  await page.click('.chip-row .chip:nth-child(2)'); // All
  check('map completion shows in the checklist', (await page.getAttribute('.item[data-item="rwl-bravado-banshee"] .toggle', 'aria-pressed')) === 'true');
  await page.click('.item[data-item="rwl-ubermacht-cypher"] .toggle');
  await page.click('.tab[data-tab="map"]');
  await page.waitForSelector(SPOT);
  const doneMarkers = await page.$$eval('.pin-done', (p) => p.length);
  check('checklist completion shows on the map (Cypher has 3 mapped spots + Banshee 1)', doneMarkers === 4, `${doneMarkers}`);

  // Hide delivered.
  await page.click('.map-chips .chip:first-child');
  const hidden = await page.$$eval(SPOT, (m) => m.length);
  check('Hide delivered removes delivered markers', hidden === MAPPED - 4, `${hidden}`);
  await page.click('.map-chips .chip:first-child');
  check('turning it off brings them back', (await page.$$eval(SPOT, (m) => m.length)) === MAPPED);

  // Category filter (one collection today): toggling off is not allowed to hide everything by accident.
  check('category filter chip shows the collection', (await page.textContent('.map-chips')).includes("Randy's cars"));

  // Accessible list fallback.
  await page.click('.map-fab');
  await page.waitForSelector('.map-list:not([hidden]) .map-list-btn');
  check('List view lists every mapped spot', (await page.$$eval('.map-list-btn[data-spot]', (b) => b.length)) === MAPPED);
  check('List names cars without a position', (await page.textContent('.map-list')).includes('no map position yet'));
  await page.click('.map-list-btn[data-spot="rwl-pegassi-tempesta--lake-tallaloko-chalet"]');
  await page.waitForSelector('.map-card:not([hidden])');
  check('choosing from the list opens that spot', (await page.textContent('.map-card')).includes('Tempesta'));

  // Keyboard: markers are focusable and Enter opens them.
  await page.click('.map-card .icon-btn[aria-label="Close"]');
  await page.focus(SPOT);
  await page.keyboard.press('Enter');
  check('Enter on a focused marker opens its card', !(await page.$eval('.map-card', (c) => c.hidden)));

  // Details from the card opens the shared sheet.
  await page.click('.map-card .btn-ghost');
  await page.waitForSelector('dialog.sheet[open]');
  check('Details opens the full sheet over the map', (await page.$$eval('.sheet .spawn', (s) => s.length)) >= 1);
  await page.keyboard.press('Escape');
  check('no console or CSP errors on the map', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // From a car's details in the checklist to the map.
  const p2 = await newPage({ width: 402, hash: '#/checklist/randys-wish-list/rwl-pfister-growler' });
  await p2.waitForSelector('dialog.sheet[open]');
  await p2.click('.sheet a.btn-map[data-map-action="rwl-pfister-growler--southside-dealership"]');
  await p2.waitForSelector('.map-card:not([hidden])');
  check('the map button opens the map at that spot', (await p2.textContent('.map-card')).includes('Growler') && (await p2.textContent('.map-card')).includes('Southside'));
  check('the marker for that spot is the selected one', (await p2.$$eval('.pin-selected', (p) => p.length)) === 1);
  check('no sheet is left open over the map', (await p2.$('dialog.sheet[open]')) === null);
  check('the map card offers Back to the details', (await p2.$('.map-card [data-map-back]')) !== null);
  await p2.click('.map-card [data-map-back]');
  await p2.waitForSelector('dialog.sheet[open]');
  check('Back returns to the same car\'s details', (await p2.textContent('.sheet-title')).includes('Growler'));
  await p2.context().close();

  // Opening a map link directly (no in-app history) has no Back button.
  const p3 = await newPage({ width: 402, hash: '#/map?spot=rwl-pfister-growler--southside-dealership' });
  await p3.waitForSelector('.map-card:not([hidden])');
  check('a direct map link shows Details instead of Back', (await p3.$('.map-card [data-map-back]')) === null);
  await p3.context().close();

  // Staging builds without tiles say so instead of showing a broken map.
  const st = await newPage({ width: 402, base: '/staging/', hash: '#/map' });
  await st.waitForSelector('.leaflet-marker-icon');
  check('a build without tiles explains the missing base map', (await st.textContent('.map-notice')).includes('not included'));
  check('without tiles there are no tile requests or errors', st.errors.length === 0, st.errors.join(' | '));
  await st.context().close();

  for (const width of [320, 430]) {
    const p = await newPage({ width, hash: '#/map' });
    await p.waitForSelector('.leaflet-marker-icon');
    check(`${width}px map: no horizontal overflow`, await noHorizontalOverflow(p));
    await p.context().close();
  }
  const land = await newPage({ width: 874, height: 402, hash: '#/map' });
  await land.waitForSelector('.leaflet-marker-icon');
  const h = await land.$eval('.map-wrap', (el) => el.getBoundingClientRect().height);
  check('landscape phone keeps a usable map area', h >= 200, `${h}px`);
  await land.context().close();

  const desk = await newPage({ width: 1280, height: 860, hash: '#/map?spot=rwl-granforma-zorrusso--hathaway-apartments' });
  await desk.waitForSelector('.map-card:not([hidden])');
  await desk.waitForFunction(() => document.querySelectorAll('.leaflet-tile-loaded').length > 3);
  check('desktop map: no horizontal overflow', await noHorizontalOverflow(desk));
  await shot(desk, 'desktop-map');
  await desk.context().close();
}
