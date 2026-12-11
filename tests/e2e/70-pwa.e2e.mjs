// Installable app and offline support (#9): offline reopen and tracking,
// map offline notice, staging/production worker isolation on one origin,
// user-controlled updates that keep progress, and failed updates.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildSite } from '../../scripts/lib/build.mjs';

export const title = 'Install and offline (PWA)';

const ITEM = 'rwl-bravado-banshee';
const LIST = '#/checklist/randys-wish-list';

// Waits until this page's own environment has an active worker.
async function ownWorker(page) {
  return page.evaluate(async () => {
    const own = new URL('./', location.href).href;
    for (let i = 0; i < 200; i++) {
      const r = await navigator.serviceWorker.getRegistration('./');
      if (r && r.scope === own && r.active?.state === 'activated') return r.active.scriptURL;
      await new Promise((ok) => setTimeout(ok, 50));
    }
    return null;
  });
}
const controller = (page) => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL || null);
// Opens the "All" filter so collected items stay listed, then reads the toggle.
async function pressed(page) {
  await page.click('.view-collection .chip-row .chip:nth-child(2)');
  return page.getAttribute(`.item[data-item="${ITEM}"] .toggle`, 'aria-pressed');
}

export default async function ({ page: newPage, check, shot, origin, noHorizontalOverflow, smallTargets, root, updateOut }) {
  // ---------- Production: first visit sets up offline use ----------
  const page = await newPage({ width: 402, hash: LIST });
  const context = page.context();
  const prodSw = await ownWorker(page);
  check('production registers its own worker at /sw.js', prodSw === `${origin}/sw.js`, String(prodSw));
  check('first visit is not taken over mid-session (no mixed versions)', (await controller(page)) === null);
  const caches0 = await page.evaluate(() => caches.keys());
  check('production caches are namespaced', caches0.length === 1 && /^atlasvi-production-shell-[0-9a-f]{12}$/.test(caches0[0]), caches0.join(','));

  await page.goto(`${origin}/#/settings`);
  await page.waitForSelector('[data-testid="offline-status"]');
  check('Settings says offline use is ready', (await page.textContent('[data-testid="offline-status"]')) === 'Ready for offline use');
  const installText = await page.textContent('[data-testid="install-row"]');
  check('Settings explains how to install without a fake prompt', /Install atlasVI/.test(installText) && /menu|Share/.test(installText), installText);
  check('Settings install card: no horizontal overflow', await noHorizontalOverflow(page));
  const small = await smallTargets(page, '[data-testid="install-row"] button, [data-testid="map-cache-row"] button');
  check('Settings install card: touch targets are large enough', small.length === 0, small.join(', '));
  await page.locator('[data-testid="install-row"]').scrollIntoViewIfNeeded();
  await shot(page, 'phone-402-pwa-settings');

  // ---------- Offline: reopen, track, search, reload ----------
  check('no console errors while online', page.errors.length === 0, page.errors.join(' | '));
  await context.setOffline(true);
  await page.goto(`${origin}/${LIST}`);
  await page.reload(); // a hash change alone is not a new page load
  await page.waitForSelector('.view-collection .item');
  check('the app reopens offline', true);
  check('offline reopen is served by the worker', (await controller(page)) === `${origin}/sw.js`);
  check('the Offline badge shows', await page.isVisible('[data-testid="offline-badge"]'));
  await page.fill('#q', 'banshee');
  check('search works offline', (await page.$$eval('.item', (e) => e.length)) === 1);
  await page.fill('#q', '');
  await page.click(`.item[data-item="${ITEM}"] .toggle`);
  check('an item can be marked collected offline', (await pressed(page)) === 'true');
  check('progress updates offline', (await page.textContent('[data-testid="done-count"]')) === '1');
  await shot(page, 'phone-402-pwa-offline-checklist');
  await page.reload();
  await page.waitForSelector('.view-collection .item');
  check('offline progress survives an offline reload', (await pressed(page)) === 'true');
  await page.click(`.item[data-item="${ITEM}"] .toggle`);
  check('an item can be unchecked offline', (await pressed(page)) === 'false');
  await page.click(`.item[data-item="${ITEM}"] .toggle`);

  await page.click(`.item[data-item="${ITEM}"] .item-main`);
  await page.waitForSelector('dialog.sheet[open]');
  check('location guides open offline', (await page.textContent('dialog.sheet[open]')).length > 50);
  await page.keyboard.press('Escape');

  await page.goto(`${origin}/#/map`);
  await page.waitForSelector('.leaflet-container');
  await page.waitForSelector('[data-testid="map-offline"]');
  check('the map opens offline and says unseen areas stay blank', /blank until you reconnect/.test(await page.textContent('[data-testid="map-offline"]')));
  check('map markers still show offline', (await page.$$('.leaflet-marker-icon')).length > 0);
  await shot(page, 'phone-402-pwa-offline-map');

  // Unsaved map tiles fail while offline; that is the documented behaviour.
  const offlineErrors = page.errors.filter((e) => !/Failed to load resource: net::ERR_(FAILED|INTERNET_DISCONNECTED)/.test(e));
  check('offline: no errors other than unsaved map tiles', offlineErrors.length === 0, offlineErrors.join(' | '));
  page.errors.length = 0;
  await context.setOffline(false);
  await page.waitForFunction(() => navigator.onLine);
  check('the Offline badge hides when back online', await page.isHidden('[data-testid="offline-badge"]'));
  check('the map notice clears when back online', (await page.$('[data-testid="map-offline"]')) === null);
  await page.click('.leaflet-control-zoom-in');
  await page.waitForTimeout(1500); // let some tiles load and be saved
  const tileCount = await page.evaluate(async () => {
    const name = (await caches.keys()).find((n) => n.startsWith('atlasvi-production-tiles-'));
    return name ? (await (await caches.open(name)).keys()).length : 0;
  });
  check('viewed map tiles are saved for offline use', tileCount > 0, String(tileCount));

  // ---------- Staging on the same origin ----------
  const stg = await context.newPage();
  stg.errors = [];
  stg.on('console', (m) => { if (m.type() === 'error') stg.errors.push(m.text()); });
  const servedByWorker = [];
  // Only the first load, while the production worker may still control the page.
  let loads = 0;
  stg.on('framenavigated', (f) => { if (f === stg.mainFrame()) loads++; });
  stg.on('response', (r) => { if (loads <= 1 && r.fromServiceWorker()) servedByWorker.push(r.url()); });
  await stg.goto(`${origin}/staging/${LIST}`);
  await stg.waitForSelector('.view-collection .item');
  check('production worker serves nothing under /staging/ on the first visit', servedByWorker.length === 0, servedByWorker.slice(0, 3).join(', '));
  check('staging starts with its own empty progress', (await pressed(stg)) === 'false');
  // The page reloads itself onto staging's own worker once it is active.
  let stgCtl = null;
  for (let i = 0; i < 100 && stgCtl !== `${origin}/staging/sw.js`; i++) {
    await stg.waitForTimeout(100);
    stgCtl = await controller(stg).catch(() => null);
  }
  await stg.waitForSelector('.view-collection .item');
  check('staging moves onto its own worker at /staging/sw.js without a manual reload', stgCtl === `${origin}/staging/sw.js`, String(stgCtl));
  const regs = await stg.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map((r) => r.scope).sort());
  check('two separate registrations: / and /staging/', JSON.stringify(regs) === JSON.stringify([`${origin}/`, `${origin}/staging/`]), regs.join(','));
  const keys = await stg.evaluate(() => caches.keys());
  check('each environment has its own caches', keys.some((k) => k.startsWith('atlasvi-production-shell-')) && keys.some((k) => k.startsWith('atlasvi-staging-shell-')), keys.join(','));
  const stgManifest = await stg.evaluate(async () => (await fetch('manifest.webmanifest')).json());
  check('staging installs under its own name', stgManifest.name.includes('Staging'));

  await context.setOffline(true);
  await stg.reload();
  await stg.waitForSelector('.view-collection .item');
  check('staging also reopens offline from its own worker', (await controller(stg)) === `${origin}/staging/sw.js`);
  await page.goto(`${origin}/${LIST}`);
  await page.waitForSelector('.view-collection .item');
  check('production is still controlled by the production worker', (await controller(page)) === `${origin}/sw.js`);
  check('production progress is untouched by staging', (await pressed(page)) === 'true');
  await context.setOffline(false);
  check('no console errors on production or staging', page.errors.length === 0 && stg.errors.length === 0, [...page.errors, ...stg.errors].join(' | '));
  await context.close();

  // ---------- Updates (a dev build at /upd/ that this test rebuilds) ----------
  const rebuild = (version) => buildSite({ src: join(root, 'src'), out: updateOut, env: 'dev', version, build: '0000000' });
  const upd = await newPage({ width: 402, base: '/upd/', hash: LIST });
  // Progress saved before the app had a worker (like v0.1.0) must survive.
  await upd.click(`.item[data-item="${ITEM}"] .toggle`);
  await ownWorker(upd);
  await upd.reload();
  await upd.waitForSelector('.view-collection .item');
  check('update test starts on version 0.0.0 under its worker', (await controller(upd)) === `${origin}/upd/sw.js`);

  try {
    rebuild('0.0.1');
    await upd.evaluate(async () => (await navigator.serviceWorker.getRegistration('./')).update());
    await upd.waitForSelector('[data-testid="update-banner"]:not([hidden])', { timeout: 10000 });
    check('an Update ready banner appears when a new version has downloaded', true);
    const oldInfo = await upd.evaluate(async () => (await fetch('js/build-info.js')).text());
    check('until the user reloads, the old version keeps serving every file', oldInfo.includes('"version":"0.0.0"'));
    check('update banner: no horizontal overflow', await noHorizontalOverflow(upd));
    const smallUpd = await smallTargets(upd, '[data-testid="update-banner"] button');
    check('update banner buttons are large enough', smallUpd.length === 0, smallUpd.join(', '));
    await shot(upd, 'phone-402-pwa-update');

    await upd.click('[data-testid="update-banner"] button:has-text("Later")');
    check('Later hides the banner', await upd.isHidden('[data-testid="update-banner"]'));
    await upd.goto(`${origin}/upd/#/settings`);
    await upd.reload();
    await upd.waitForSelector('[data-testid="update-banner"]:not([hidden])');
    check('the banner comes back on the next visit while an update waits', true);
    await Promise.all([upd.waitForEvent('load'), upd.click('[data-testid="update-reload"]')]);
    await upd.waitForSelector('[data-testid="app-version"]');
    check('Reload activates the new version', (await upd.textContent('[data-testid="app-version"]')) === '0.0.1');
    check('the banner is gone after updating', await upd.isHidden('[data-testid="update-banner"]'));
    const updKeys = await upd.evaluate(() => caches.keys());
    check('the old version\'s cache is cleaned up', updKeys.filter((k) => k.startsWith('atlasvi-dev-shell-')).length === 1, updKeys.join(','));
    await upd.goto(`${origin}/upd/${LIST}`);
    await upd.waitForSelector('.view-collection .item');
    check('progress is kept through the update', (await pressed(upd)) === 'true');

    // A failed download (missing file) must leave the working version alone.
    rebuild('0.0.2');
    rmSync(join(updateOut, 'data', 'catalog.json'));
    await upd.evaluate(async () => { try { await (await navigator.serviceWorker.getRegistration('./')).update(); } catch { /* expected */ } });
    await upd.waitForTimeout(1500);
    check('a failed update shows no banner', await upd.isHidden('[data-testid="update-banner"]'));
    await upd.context().setOffline(true);
    await upd.reload();
    await upd.waitForSelector('.view-collection .item');
    check('after a failed update the previous version still works offline', (await pressed(upd)) === 'true');
    await upd.goto(`${origin}/upd/#/settings`);
    await upd.waitForSelector('[data-testid="app-version"]');
    check('and it is still the previous version', (await upd.textContent('[data-testid="app-version"]')) === '0.0.1');
    check('no console errors during updates', upd.errors.length === 0, upd.errors.join(' | '));
  } finally {
    rebuild('0.0.0');
    await upd.context().close();
  }

  // ---------- Desktop ----------
  const desk = await newPage({ width: 1280, height: 860, hash: '#/settings' });
  await desk.waitForSelector('[data-testid="install-row"]');
  await ownWorker(desk);
  await desk.locator('[data-testid="install-row"]').scrollIntoViewIfNeeded();
  await shot(desk, 'desktop-pwa-settings');
  check('desktop: no horizontal overflow', await noHorizontalOverflow(desk));
  await desk.context().close();
}
