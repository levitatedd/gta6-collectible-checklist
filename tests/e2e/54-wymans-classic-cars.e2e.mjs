// Wyman's Classic Cars (#24) at phone and desktop widths.
export const title = "Wyman's Classic Cars: wreck scans, stages and edition";

const LIST = '#/checklist/wymans-classic-cars';
const CAR = 'wcc-sirius-transgressor';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  for (const width of [402, 1280]) {
    const tag = width < 760 ? 'phone-402' : 'desktop-1280';
    const page = await newPage({ width, height: width < 760 ? 874 : 900, scale: 2, hash: LIST });
    await page.waitForSelector('.view-collection .item');
    check(`${tag}: lists five cars`, (await page.$$eval('.item', (e) => e.length)) === 5);
    const summary = await page.textContent('.collection-summary');
    check(`${tag}: Ultimate Edition restriction is shown`, summary.includes('Ultimate Edition'), summary);
    check(`${tag}: no horizontal overflow on the list`, await noHorizontalOverflow(page));
    await shot(page, `wymans-classic-cars-${tag}-list`);

    await page.click(`.item[data-item="${CAR}"] .item-main`);
    await page.waitForSelector('dialog.sheet[open]');
    const sheet = await page.textContent('.sheet');
    check(`${tag}: the sheet counts the wrecks`, sheet.includes('Find all 3 wrecks · 0 found'), sheet.slice(0, 200));
    check(`${tag}: the map buttons use the standard labels (#65)`, (await page.$$eval('.sheet a.btn-map', (a) => a.map((x) => x.textContent.trim()))).every((t) => /^Show (Approx\. )?Location On Map$/.test(t)));
    check(`${tag}: every wreck of this car has an approximate map button (#60)`, (await page.$$eval('.sheet a.btn-map', (a) => a.length)) === 3);

    await page.click(`.sheet .step-tick[data-step="${CAR}--gellhorn-ave-garage"]`);
    await page.click(`.sheet .step-tick[data-step="${CAR}::fee-paid"]`);
    check(`${tag}: a wreck scan ticks off`, (await page.textContent('.sheet')).includes('1 found'));
    check(`${tag}: scans and stages do not restore the car`, (await page.textContent('[data-testid="done-count"]')) === '0');
    const small = await smallTargets(page, '.sheet button, .sheet .btn');
    check(`${tag}: sheet controls are at least 44px`, small.length === 0, small.join(', '));
    check(`${tag}: no horizontal overflow in the sheet`, await noHorizontalOverflow(page));
    await shot(page, `wymans-classic-cars-${tag}-sheet`);
    await page.keyboard.press('Escape');

    await page.waitForSelector('.view-collection');
    await page.click(`.item[data-item="${CAR}"] .toggle`);
    check(`${tag}: one tap marks the car restored`, (await page.textContent('[data-testid="done-count"]')) === '1' && (await page.textContent('.toast')).includes('restored'));
    await page.click('.toast-action');
    check(`${tag}: Undo works`, (await page.textContent('[data-testid="done-count"]')) === '0');
    check(`${tag}: no console errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }

  // Standard Edition players can hide it.
  const page = await newPage({ width: 402, hash: '#/settings' });
  await page.waitForSelector('#hide-editions');
  await page.click('label[for="hide-editions"]');
  await page.goto(page.url().replace(/#.*/, '#/checklist'));
  await page.waitForSelector('.view .grid');
  check('hiding edition exclusives hides Wyman\'s cars', (await page.$('[data-collection="wymans-classic-cars"]')) === null);
  await page.context().close();
}
