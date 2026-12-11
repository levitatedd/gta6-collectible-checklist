// Kenton's Treasures and Underwater Discoveries (#28): lists, sheets, the
// shared-wreck links, one-tap marking with undo, and Kenton's shop on the map.
export const title = "Kenton's Treasures and Underwater Discoveries";

const KT = '#/checklist/kentons-treasures';
const UD = '#/checklist/underwater-discoveries';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, scale: 2, hash: KT });
  await page.waitForSelector('.view-collection .item');
  const rows = await page.$$eval('.item', (e) => e.length);
  check('Kenton\'s Treasures lists 41 pieces', rows === 41, `${rows}`);
  check('the list has no horizontal overflow at 402px', await noHorizontalOverflow(page));
  await shot(page, 'kentons-treasures-phone-402-list');

  const item = 'kt-noche-antique-candlestick';
  await page.click(`.item[data-item="${item}"] .toggle`);
  check('one tap marks a treasure recovered', (await page.getAttribute(`.item[data-item="${item}"] .toggle`, 'aria-pressed')) === 'true');
  check('progress updates immediately', (await page.textContent('[data-testid="done-count"]')) === '1');
  check('the toast uses the collection verb and offers Undo', (await page.textContent('.toast')).toLowerCase().includes('recovered') && (await page.$('.toast-action')) !== null);
  await page.click('.toast-action');
  check('Undo restores the treasure', (await page.textContent('[data-testid="done-count"]')) === '0');

  await page.click(`.item[data-item="${item}"] .item-main`);
  await page.waitForSelector('dialog.sheet[open]');
  const sheet = await page.textContent('.sheet');
  check('the sheet names the set and dive site', sheet.includes('Nuestra Señora de la Noche'));
  check('the sheet explains how to get it', (await page.textContent('.sheet .acquisition')).includes('metal detector'));
  check('the dive site is tagged underwater', sheet.includes('Underwater'));
  // Every dive site has an approximate position since the #60 screenshot pass.
  check('the dive site has an approximate map button', (await page.textContent('.sheet a.btn-map')).trim() === 'Show Approx. Location On Map');
  const small = await smallTargets(page, '.sheet button, .sheet .btn');
  check('sheet controls are at least 44px', small.length === 0, small.join(', '));
  check('the sheet has no horizontal overflow', await noHorizontalOverflow(page));
  await shot(page, 'kentons-treasures-phone-402-sheet');
  await page.keyboard.press('Escape');
  // Closing a sheet steps back in history; let that land before navigating on.
  await page.waitForFunction((l) => location.hash === l, KT);

  await page.goto(page.url().replace(/#.*/, UD));
  await page.waitForSelector('.view-collection .item');
  const discoveries = await page.$$eval('.item', (e) => e.length);
  check('Underwater Discoveries lists 33 sites', discoveries === 33, `${discoveries}`);
  await shot(page, 'underwater-discoveries-phone-402-list');
  await page.click('.item[data-item="ud-selfie-circle"] .item-main');
  await page.waitForSelector('dialog.sheet[open]');
  check('a county conflict is shown on the site', (await page.textContent('.sheet')).includes('Kelly County'));
  await page.keyboard.press('Escape');
  await page.waitForFunction((l) => location.hash === l, UD);

  await page.goto(page.url().replace(/#.*/, '#/map'));
  await page.waitForSelector('.leaflet-marker-icon[data-place="kentons-shop"]');
  await page.click('.leaflet-marker-icon[data-place="kentons-shop"]');
  await page.waitForSelector('.map-card:not([hidden])');
  const card = await page.textContent('.map-card');
  check("Kenton's shop is on the map as a place, not a collectible", card.includes('Island Dreams') && card.includes('Not a collectible'));
  await shot(page, 'kentons-treasures-phone-402-map-shop');
  check('no console or CSP errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  const desk = await newPage({ width: 1280, height: 800, hash: KT });
  await desk.waitForSelector('.view-collection .item');
  check('desktop has no horizontal overflow', await noHorizontalOverflow(desk));
  await shot(desk, 'kentons-treasures-desktop-1280-list');
  await desk.click('.item[data-item="kt-belpoint-golden-fish"] .item-main');
  await desk.waitForSelector('dialog.sheet[open]');
  check('late sets show their chapter', (await desk.textContent('.sheet')).includes('3'));
  await shot(desk, 'kentons-treasures-desktop-1280-sheet');
  await desk.context().close();
  // The 100% goal counts whole sets: 5 of the 7.
  const home = await newPage({ width: 402, scale: 2, hash: '#/' });
  await home.waitForSelector('[data-goal="kentons-sets-100"]');
  const goalText = async () => home.textContent('[data-goal="kentons-sets-100"]');
  check('Home shows the sets goal as 0 of 5 sets, 7 count, reported', (await goalText()).includes('0 of 5 sets needed') && (await goalText()).includes('7 sets count towards it') && (await goalText()).includes('Reported'), await goalText());
  await home.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.endsWith('.progress')) || 'gta6cc.production.progress';
    const r = JSON.parse(localStorage.getItem(k) || '{"schema":1,"items":{}}');
    const at = new Date().toISOString();
    for (const id of ['golden-pendant', 'golden-chalice', 'ancient-snuff-box', 'ceremonial-spoon', 'battered-doubloon']) r.items[`kt-etica-laxa-${id}`] = { done: true, at };
    r.items['kt-noche-dragon-pipe'] = { done: true, at };
    localStorage.setItem(k, JSON.stringify(r));
  });
  await home.reload();
  await home.waitForSelector('[data-goal="kentons-sets-100"]');
  check('a complete set counts; a partial set does not', (await goalText()).includes('1 of 5 sets needed'), await goalText());
  await home.locator('[data-goal="kentons-sets-100"]').scrollIntoViewIfNeeded();
  await shot(home, 'kentons-treasures-phone-402-goal');
  await home.context().close();
}
