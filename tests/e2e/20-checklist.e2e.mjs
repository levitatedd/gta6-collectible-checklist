export const title = "Randy's Wish List checklist, progress and undo";

const LIST = '#/checklist/randys-wish-list';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets, origin }) {
  const page = await newPage({ width: 402, scale: 2 });
  await page.waitForSelector('.collection-card[data-collection="randys-wish-list"]');
  check('Home shows the collection with 22 to go', (await page.textContent('[data-collection="randys-wish-list"] .collection-meta')) === '22 cars to go');
  check('Home labels totals as reported by guides', (await page.textContent('.fineprint')).includes('not been confirmed in-game'));
  await shot(page, 'phone-402-home');

  await page.click('.collection-card[data-collection="randys-wish-list"]');
  await page.waitForSelector('.view-collection .item');
  check('collection opens from Home', page.url().endsWith(LIST));
  check('Checklist tab is current inside a collection', (await page.getAttribute('.tab[data-tab="checklist"]', 'aria-current')) === 'page');
  const rows = await page.$$eval('.item', (els) => els.length);
  check('To do shows all 22 cars, once each', rows === 22, `${rows}`);
  check('spoiler cars are hidden by default', (await page.$$eval('.item-name.is-hidden', (els) => els.length)) === 2);
  check('result line mentions hidden spoilers', (await page.textContent('.result-line')).includes('2 spoilers hidden'));
  await shot(page, 'phone-402-checklist');

  // One tap marks delivered, updates progress immediately and offers undo.
  const first = await page.getAttribute('.item:first-child', 'data-item');
  await page.click(`.item[data-item="${first}"] .toggle`);
  check('one tap marks the car delivered', (await page.getAttribute(`.item[data-item="${first}"] .toggle`, 'aria-pressed')) === 'true');
  check('progress updates immediately', (await page.textContent('[data-testid="done-count"]')) === '1');
  check('a toast offers Undo', (await page.textContent('.toast')).includes('marked delivered') && (await page.$('.toast-action')) !== null);
  await shot(page, 'phone-402-toast');
  await page.click('.toast-action');
  check('Undo restores the previous state', (await page.textContent('[data-testid="done-count"]')) === '0');
  check('the row shows not delivered again', (await page.getAttribute(`.item[data-item="${first}"] .toggle`, 'aria-pressed')) === 'false');

  await page.click(`.item[data-item="${first}"] .toggle`);
  await page.reload();
  await page.waitForSelector('.view-collection .item');
  check('progress survives a reload', (await page.textContent('[data-testid="done-count"]')) === '1');

  // Search and filters persist when leaving and coming back.
  await page.fill('#q', 'banshee');
  check('search narrows the list', (await page.$$eval('.item', (e) => e.length)) === 1);
  await page.click('.tab[data-tab="settings"]');
  await page.waitForSelector('#show-spoilers');
  await page.goBack();
  await page.waitForSelector('.view-collection');
  check('search is kept after navigating away and back', (await page.inputValue('#q')) === 'banshee' && (await page.$$eval('.item', (e) => e.length)) === 1);
  await page.click('.link-btn');
  check('Reset filters clears the search', (await page.inputValue('#q')) === '' && (await page.$$eval('.item', (e) => e.length)) === 21);
  await page.click('.chip-row .chip:nth-child(3)');
  check('Delivered filter shows only delivered cars', (await page.$$eval('.item', (e) => e.length)) === 1);
  await page.click('.chip-row .chip:nth-child(1)');
  await page.selectOption('#area', 'Southside');
  const southside = await page.$$eval('.item', (e) => e.length);
  check('area filter narrows the list', southside > 0 && southside < 22, `${southside}`);
  await page.selectOption('#area', 'all');

  // Details sheet.
  const banshee = '.item[data-item="rwl-bravado-banshee"] .item-main';
  await page.click(banshee);
  await page.waitForSelector('dialog.sheet[open]');
  check('tapping a car opens its details', page.url().endsWith(`${LIST}/rwl-bravado-banshee`));
  const spots = await page.$$eval('.sheet .spawn', (e) => e.length);
  check('details list every reported spot', spots >= 2, `${spots}`);
  check('details cite how many guides report a spot', (await page.textContent('.sheet .spawn')).includes('guides'));
  check('details say spots are not yet checked in-game', (await page.textContent('.sheet .spawn')).includes('Not yet checked in-game'));
  const mapBtn = '.sheet .spawn[data-spawn="rwl-bravado-banshee--sunrise-premium-autos"] a.btn-map';
  check('a mapped spot has a prominent "Show car" button', ((await page.textContent(mapBtn)) || '').trim() === 'Show car');
  const btnBox = await page.$eval(mapBtn, (el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  check('"Show car" is a comfortable touch target', btnBox.h >= 44 && btnBox.w >= 88, JSON.stringify(btnBox));
  check('the map action says the position is approximate', (await page.textContent('.sheet .spawn[data-spawn="rwl-bravado-banshee--sunrise-premium-autos"] .map-action-note')).includes('Approximate'));
  check('the map action is separate from the verification line', (await page.$('.sheet .spawn-verify a')) === null);
  check('a spot without a position says so instead of offering the map', (await page.textContent('.sheet .spawn[data-spawn="rwl-bravado-banshee--sweetbay-inn"] [data-map-action="none"]')).includes('No map position yet')
    && (await page.$('.sheet .spawn[data-spawn="rwl-bravado-banshee--sweetbay-inn"] a.btn-map')) === null);
  check('details no longer repeat source lists or guide names', (await page.$('.sheet .sources')) === null && !(await page.textContent('.sheet')).includes('Reported by'));
  check('details point to the sources in Settings', (await page.$('.sheet [data-sources-link]')) !== null);
  check('sheet has no horizontal overflow', await noHorizontalOverflow(page));
  const smallInSheet = await smallTargets(page, '.sheet button, .sheet .btn');
  check('sheet buttons are at least 44px', smallInSheet.length === 0, smallInSheet.join(', '));
  await shot(page, 'phone-402-details');
  await page.click('.sheet .btn-done');
  check('marking delivered in the sheet updates the list behind it', (await page.textContent('[data-testid="done-count"]')) === '2');
  await page.click('.sheet .icon-btn[aria-label="Close"]');
  await page.waitForFunction(() => !document.querySelector('dialog.sheet'));
  await page.waitForFunction((l) => location.hash === l, LIST, { timeout: 3000 }).catch(() => {});
  check('closing the sheet returns to the list URL', page.url().endsWith(LIST), page.url());

  // Deep link straight to a car, then close: stays in the app.
  await page.goto(`${origin}/${LIST}/rwl-pegassi-toros`);
  await page.waitForSelector('dialog.sheet[open]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog.sheet'));
  await page.waitForFunction((l) => location.hash === l, LIST, { timeout: 3000 }).catch(() => {});
  check('Escape closes a deep-linked sheet and stays on the list', page.url().endsWith(LIST));

  // Spoilers
  await page.click('.item:has(.is-hidden) .item-main');
  await page.waitForSelector('.spoiler-card');
  check('a spoiler car asks before revealing', (await page.textContent('.sheet')).includes('Show this spoiler'));
  await page.click('.spoiler-card .btn');
  check('revealing shows the name', !(await page.textContent('.sheet .sheet-title')).includes('Hidden'));
  await page.keyboard.press('Escape');
  await page.click('.tab[data-tab="settings"]');
  await page.click('#show-spoilers');
  await page.click('.tab[data-tab="checklist"]');
  await page.click('.collection-card[data-collection="randys-wish-list"]');
  await page.waitForSelector('.view-collection .item');
  check('Show spoilers reveals every name', (await page.$$eval('.item-name.is-hidden', (e) => e.length)) === 0);

  // Reset needs confirmation, and can be undone.
  await page.click('.tab[data-tab="settings"]');
  await page.click('[data-reset="randys-wish-list"]');
  await page.waitForSelector('dialog.dialog[open]');
  await page.click('dialog.dialog button[value="cancel"]');
  await page.click('.tab[data-tab="home"]');
  check('cancelling reset keeps progress', (await page.textContent('[data-collection="randys-wish-list"] .collection-meta')) === '20 cars to go');
  await page.click('.tab[data-tab="settings"]');
  await page.click('[data-reset="randys-wish-list"]');
  await page.click('dialog.dialog button[value="ok"]');
  await page.waitForSelector('.toast-action');
  await page.click('.tab[data-tab="home"]');
  check('confirmed reset clears progress', (await page.textContent('[data-collection="randys-wish-list"] .collection-meta')) === '22 cars to go');
  await page.click('.toast-action');
  check('reset can be undone', (await page.textContent('[data-collection="randys-wish-list"] .collection-meta')) === '20 cars to go');
  check('no console or CSP errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // Staging shares the origin but must not see production progress.
  const two = await newPage({ width: 402, hash: LIST });
  await two.waitForSelector('.view-collection .item');
  await two.click('.item:first-child .toggle');
  await two.goto(`${origin}/staging/${LIST}`);
  await two.waitForSelector('.view-collection .item');
  check('staging does not see production progress (same origin)', (await two.textContent('[data-testid="done-count"]')) === '0');
  await two.click('.item:nth-child(2) .toggle');
  await two.click('.item:nth-child(3) .toggle');
  await two.goto(`${origin}/${LIST}`);
  await two.waitForSelector('.view-collection .item');
  check('production does not see staging progress', (await two.textContent('[data-testid="done-count"]')) === '1');
  const keys = await two.evaluate(() => Object.keys(localStorage).sort());
  check('storage keys are namespaced by environment', keys.every((k) => k.startsWith('gta6cc.production.') || k.startsWith('gta6cc.staging.')), keys.join(','));
  await two.context().close();

  for (const width of [320, 360, 430]) {
    const p = await newPage({ width, hash: LIST });
    await p.waitForSelector('.view-collection .item');
    check(`${width}px checklist: no horizontal overflow`, await noHorizontalOverflow(p));
    const small = await smallTargets(p);
    check(`${width}px checklist: touch targets at least 44px`, small.length === 0, small.slice(0, 5).join(', '));
    if (width === 320) await shot(p, 'phone-320-checklist');
    await p.context().close();
  }

  const desk = await newPage({ width: 1280, height: 900, hash: LIST, scale: 1 });
  await desk.waitForSelector('.view-collection .item');
  check('desktop checklist: no horizontal overflow', await noHorizontalOverflow(desk));
  await shot(desk, 'desktop-checklist');
  await desk.click('.item[data-item="rwl-bravado-banshee"] .item-main');
  await desk.waitForSelector('dialog.sheet[open]');
  await shot(desk, 'desktop-details');
  await desk.context().close();
}
