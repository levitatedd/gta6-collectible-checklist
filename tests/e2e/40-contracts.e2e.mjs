// The shared collection contract (docs/collections.md), exercised with a
// test-only collection served at /fixture/ (see run.mjs). Not game data.
export const title = 'Collection contract (fixture collection)';

import { loadCatalogFiles } from '../../tools/catalog-files.mjs';

const LIST = '#/checklist/test-contracts';
// The fixture adds one underwater marker to those in the shipped catalog (#60).
const UNDERWATER = 1 + Object.values(loadCatalogFiles().collections)
  .flatMap((c) => c.items.flatMap((it) => it.spawns)).filter((s) => s.coords && s.tags?.includes('underwater')).length;

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, base: '/fixture/', hash: `${LIST}/tc-all-scans` });
  await page.waitForSelector('dialog.sheet[open]');
  const sheet = async () => page.textContent('.sheet');
  check('collection icon, subtitle and kicker come from the data', (await page.$('.sheet .item-thumb .icon-dive')) !== null && (await sheet()).includes('Fixture subtitle'));
  check('acquisition method and text are shown', (await page.textContent('.sheet .acquisition')).includes('Scan: Scan every wreck site.'));
  check('item availability shows chapters and permanent missability', (await page.textContent('.sheet .acquisition')).includes('Chapters 3–5') && (await page.textContent('.sheet .acquisition')).includes('Missable'));
  check('character is shown', (await sheet()).includes('Lucia'));
  check('item-level conflicts are shown', (await sheet()).includes('Guides disagree: Fixture conflict.'));
  check('per-location availability distinguishes temporary windows', (await page.textContent('.sheet .spawn[data-spawn="tc-all-scans--pier"]')).includes('Chapter 4 only')
    && (await page.textContent('.sheet .spawn[data-spawn="tc-all-scans--pier"]')).includes('Temporarily unavailable'));
  check('an area position gets the standard approximate map label (#65)', ((await page.textContent('.sheet a.btn-map')) || '').trim() === 'Show Approx. Location On Map');
  check('an underwater location is tagged', (await page.textContent('.sheet .spawn[data-spawn="tc-all-scans--reef"]')).includes('Underwater'));
  check('"find all" items count their locations', (await sheet()).includes('Find all 2 scans · 0 found'));

  // Sub-steps tick independently and never complete the item.
  await page.click('.sheet .step-tick[data-step="tc-all-scans--reef"]');
  await page.click('.sheet .step-tick[data-step="tc-all-scans::fee-paid"]');
  check('ticking a location updates the count', (await sheet()).includes('1 found'));
  check('a stage tick is pressed', (await page.getAttribute('.sheet .step-tick[data-step="tc-all-scans::fee-paid"]', 'aria-pressed')) === 'true');
  check('sub-steps do not complete the item', (await page.textContent('[data-testid="done-count"]')) === '0');
  check('the list row shows located progress', (await page.textContent('.item[data-item="tc-all-scans"]')).includes('1 of 2 scans'));
  const small = await smallTargets(page, '.sheet button, .sheet .btn');
  check('sheet controls are at least 44px', small.length === 0, small.join(', '));
  check('sheet has no horizontal overflow', await noHorizontalOverflow(page));
  await shot(page, 'fixture-phone-402-steps');
  await page.reload();
  await page.waitForSelector('dialog.sheet[open]');
  check('sub-steps persist across reloads', (await page.getAttribute('.sheet .step-tick[data-step="tc-all-scans--reef"]', 'aria-pressed')) === 'true');
  await page.keyboard.press('Escape');
  // Closing the sheet steps back to the list; wait for that before navigating on.
  await page.waitForFunction((l) => location.hash === l, LIST);

  // Collection-level availability, items with no marker and no locations.
  await page.waitForSelector('.view-collection');
  check('collection availability badges show on the collection', (await page.textContent('.collection-summary')).includes('From chapter 2') && (await page.textContent('.collection-summary')).includes('Test Edition'));
  // A fresh page: closing a sheet steps back in history, which would race a hash change.
  const reward = await newPage({ width: 402, base: '/fixture/', hash: `${LIST}/tc-reward` });
  await reward.waitForSelector('dialog.sheet[open]');
  check('an item with no locations says so', (await reward.textContent('.sheet')).includes('No scans known yet.'));
  check('an item can use a subset of stages', (await reward.$$eval('.sheet .step-tick', (e) => e.map((x) => x.dataset.step))).join() === 'tc-reward::collected');
  await reward.context().close();

  // Reset clears sub-steps too.
  await page.goto(page.url().replace(/#.*/, '#/settings'));
  await page.waitForSelector('[data-reset="test-contracts"]');
  await page.evaluate(() => {
    const k = 'gta6cc.dev.progress';
    const r = JSON.parse(localStorage.getItem(k));
    r.items['tc-no-marker'] = { done: true, at: new Date().toISOString() };
    localStorage.setItem(k, JSON.stringify(r));
  });
  await page.reload();
  await page.waitForSelector('[data-reset="test-contracts"]:not([disabled])');
  await page.click('[data-reset="test-contracts"]');
  await page.click('dialog[open] .btn-danger');
  await page.waitForSelector('[data-reset="test-contracts"][disabled]');
  const left = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gta6cc.dev.progress')).items));
  check('reset clears items, stages and location ticks', !left.some((k) => k.startsWith('tc-')), left.join(','));

  // Goals span collections and are labelled as unconfirmed.
  await page.goto(page.url().replace(/#.*/, '#/'));
  await page.waitForSelector('[data-goal="goal-fixture"]');
  const goal = await page.textContent('[data-goal="goal-fixture"]');
  check('a cross-collection goal shows its target and member count', goal.includes('0 of 2 needed') && goal.includes('4 items count towards it') && goal.includes('Reported'), goal);

  check('a goal can count whole sets', (await page.textContent('[data-goal="goal-fixture-sets"]')).includes('0 of 1 sets needed'));

  // Edition-exclusive collections can be hidden everywhere.
  await page.goto(page.url().replace(/#.*/, '#/settings'));
  await page.waitForSelector('#hide-editions');
  await page.click('label[for="hide-editions"]');
  await page.goto(page.url().replace(/#.*/, '#/checklist'));
  await page.waitForSelector('.view .grid');
  check('hiding edition exclusives removes the collection from the checklist', (await page.$('[data-collection="test-contracts"]')) === null && (await page.textContent('.view')).match(/\d+ edition-exclusive collections? (is|are) hidden/) !== null);
  await page.goto(page.url().replace(/#.*/, '#/'));
  await page.waitForSelector('.view-home');
  check('… and from Home', (await page.$('[data-collection="test-contracts"]')) === null);
  await page.goto(page.url().replace(/#.*/, '#/settings'));
  await page.click('label[for="hide-editions"]');

  // Map: collection icon, underwater marker, non-collectible place.
  await page.goto(page.url().replace(/#.*/, '#/map?spot=tc-all-scans--reef'));
  await page.waitForSelector('.map-card:not([hidden])');
  check('map card says an area position is approximate', (await page.textContent('.map-card .map-action-note')).includes('Approx. location')
    && (await page.getAttribute('.map-card .map-action-note .badge', 'title')) === 'Approximate: rough area only');
  check('underwater locations get their own marker style', (await page.$$eval('.pin-underwater', (e) => e.length)) === UNDERWATER);
  check('places show as their own markers', (await page.$$eval('.pin-place', (e) => e.length)) === 1);
  await page.click('.leaflet-marker-icon[data-place="place-fixture-shop"]');
  await page.waitForSelector('.map-card:not([hidden])');
  check('a place card says it is not a collectible', (await page.textContent('.map-card')).includes('Not a collectible') && (await page.textContent('.map-card')).includes('Fixture shop'));
  await page.click('.chip-row .chip:has-text("Services")');
  check('services can be hidden', (await page.$$eval('.pin-place', (e) => e.length)) === 0);
  check('no console or CSP errors in the fixture', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();
}
