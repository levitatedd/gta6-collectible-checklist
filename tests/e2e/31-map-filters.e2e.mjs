export const title = 'Map filters: Services and All collections (#69)';

const PLACE = '.leaflet-marker-icon[data-place]';
const places = (page) => page.$$eval(PLACE, (m) => m.map((e) => e.dataset.place).sort());
const pressed = (page, sel) => page.getAttribute(sel, 'aria-pressed');
const SERVICES = '.map-toggles .chip:has-text("Services")';
const ALL = '.map-collections .chip-all';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, scale: 2, hash: '#/map' });
  await page.waitForSelector(PLACE);
  const chips = await page.$$eval('.map-chips .chip', (c) => c.map((e) => e.textContent.trim()));
  check('the filter is called Services, not Places', chips.some((t) => t.startsWith('Services')) && !chips.some((t) => t.startsWith('Places')), chips.join(' | '));
  check('Services and Hide completed sit in their own toggle group', (await page.$$eval('.map-toggles .chip-toggle', (c) => c.length)) === 2);
  check('All is the first collection choice, before the scrolling list', (await page.$eval('.map-collections', (g) => g.firstElementChild.classList.contains('chip-all'))));
  check('All has an accessible name and a layers icon', (await page.getAttribute(ALL, 'aria-label')) === 'All collections' && (await page.$(`${ALL} .icon`)) !== null);
  const allBox = await page.$eval(ALL, (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, h: r.height }; });
  check('All is fully on screen at 402px without scrolling', allBox.left >= 0 && allBox.right <= 402, JSON.stringify(allBox));
  const inactiveDiffers = await page.$eval(ALL, (a) => {
    const other = document.querySelector('.map-collection-chips .chip');
    return getComputedStyle(a).borderTopColor !== getComputedStyle(other).borderTopColor;
  });
  check('All looks different from collection chips', inactiveDiffers);
  check('services are on by default and shown with All', (await pressed(page, SERVICES)) === 'true' && (await places(page)).join() === 'kentons-shop,wymans-world-auto-salvage');
  check('service markers are labelled as services, not collectibles', (await page.getAttribute(`${PLACE}[data-place="kentons-shop"]`, 'aria-label')).includes('service, not a collectible'));
  check('service markers use the service icon', (await page.$$eval('.pin-place', (p) => p.length)) === 2);
  const small = await smallTargets(page, '.map-chips button');
  check('filter chips keep 44px touch targets', small.length === 0, small.join(', '));
  check('402px: no horizontal overflow', await noHorizontalOverflow(page));
  await shot(page, 'phone-402-map-filters');

  // Collection context: each service follows its collection.
  await page.click('.map-collection-chips .chip:has-text("Kenton")');
  check("Kenton's Treasures shows Kenton's shop only", (await places(page)).join() === 'kentons-shop');
  check('All is no longer pressed when one collection is chosen', (await pressed(page, ALL)) === 'false');
  await shot(page, 'phone-402-map-filters-kenton');
  await page.click(ALL);
  await page.click('.map-collection-chips .chip:has-text("Wyman")');
  check("Wyman's cars shows the scrapyard only", (await places(page)).join() === 'wymans-world-auto-salvage');
  await page.click('.map-collection-chips .chip:has-text("Randy")');
  check("Randy's cars has no related service", (await places(page)).length === 0);
  check('the Services count follows the chosen collection', (await page.textContent(`${SERVICES} .chip-count`)).trim() === '0');

  // Selecting a service marker.
  await page.click(ALL);
  await page.click(`${PLACE}[data-place="wymans-world-auto-salvage"]`);
  await page.waitForSelector('.map-card:not([hidden])');
  const card = await page.textContent('.map-card');
  check('a service card says Service and Not a collectible', card.includes('Service') && card.includes('Not a collectible') && card.includes("Wyman's World"));
  await page.click('.map-card .icon-btn[aria-label="Close"]');

  // Toggle off, All keeps it off, and it survives a reload.
  await page.click('.map-toggles .chip:first-child'); // Hide completed on
  await page.click(SERVICES);
  check('turning Services off hides every service marker', (await places(page)).length === 0 && (await pressed(page, SERVICES)) === 'false');
  check('the Services count stays informative while off', (await page.textContent(`${SERVICES} .chip-count`)).trim() === '2');
  await page.click('.map-collection-chips .chip:has-text("Kenton")');
  await page.click(ALL);
  check('All does not reset Services or Hide completed', (await pressed(page, SERVICES)) === 'false' && (await pressed(page, '.map-toggles .chip:first-child')) === 'true');
  await page.reload();
  await page.waitForSelector('.map-chips .chip');
  await page.waitForSelector('.leaflet-marker-icon');
  check('the Services choice is remembered after a reload', (await pressed(page, SERVICES)) === 'false' && (await places(page)).length === 0);
  await page.click(SERVICES);
  await page.click('.map-toggles .chip:first-child');
  check('turning Services back on restores the markers', (await places(page)).length === 2);

  // Hidden collections hide their service.
  await page.goto(page.url().replace(/#.*/, '#/settings'));
  await page.waitForSelector('label[for="hide-editions"]');
  await page.click('label[for="hide-editions"]');
  await page.goto(page.url().replace(/#.*/, '#/map'));
  await page.waitForSelector(PLACE);
  check('a hidden collection hides its service (edition-exclusive Wyman cars)', (await places(page)).join() === 'kentons-shop');
  check('no console errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  for (const width of [320, 360, 430]) {
    const p = await newPage({ width, hash: '#/map' });
    await p.waitForSelector(PLACE);
    const box = await p.$eval(ALL, (e) => e.getBoundingClientRect().right);
    check(`${width}px: All is reachable without scrolling and nothing overflows`, box <= width && (await noHorizontalOverflow(p)), `${box}`);
    if (width === 320) await shot(p, 'phone-320-map-filters');
    await p.context().close();
  }
  const desk = await newPage({ width: 1280, height: 860, hash: '#/map' });
  await desk.waitForSelector(PLACE);
  check('desktop: filters fit on one row group without overflow', await noHorizontalOverflow(desk));
  await shot(desk, 'desktop-map-filters');
  await desk.context().close();
}
