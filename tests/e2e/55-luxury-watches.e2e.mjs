export const title = 'Luxury Watches collection (#25)';

const LIST = '#/checklist/luxury-watches';
const RATFACE = 'lw-crowex-submerge-ratface';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  for (const width of [402, 1280]) {
    const tag = width === 402 ? 'phone-402' : 'desktop-1280';
    const page = await newPage({ width, scale: width === 402 ? 2 : 1, hash: LIST });
    await page.waitForSelector('.view-collection .item');
    check(`${tag}: all 34 watches are listed`, (await page.$$eval('.item', (e) => e.length)) === 34);
    check(`${tag}: the list has no horizontal overflow`, await noHorizontalOverflow(page));
    await shot(page, `luxury-watches-${tag}-list`);

    await page.fill('#q', 'ratface');
    check(`${tag}: search finds a watch by nickname`, (await page.$$eval('.item', (e) => e.length)) === 1);
    await page.fill('#q', 'novak');
    check(`${tag}: search finds watches by brand`, (await page.$$eval('.item', (e) => e.length)) === 9);
    await page.fill('#q', '');

    await page.click(`.item[data-item="${RATFACE}"] .item-main`);
    await page.waitForSelector('dialog.sheet[open]');
    const sheet = await page.textContent('.sheet');
    check(`${tag}: the sheet shows the brand, owner and how to get it`, sheet.includes('Crowex') && sheet.includes('Jason') && sheet.includes('penthouse'));
    check(`${tag}: the map action says "Show watch"`, ((await page.textContent('.sheet a.btn-map')) || '').trim() === 'Show watch');
    check(`${tag}: the marker is labelled approximate`, sheet.includes('Approximate'));
    const small = await smallTargets(page, '.sheet button, .sheet .btn');
    check(`${tag}: sheet controls are at least 44px`, small.length === 0, small.join(', '));
    await shot(page, `luxury-watches-${tag}-sheet`);
    await page.keyboard.press('Escape');

    await page.click(`.item[data-item="${RATFACE}"] .toggle`);
    check(`${tag}: one tap marks the watch found`, (await page.textContent('[data-testid="done-count"]')) === '1' && (await page.textContent('.toast')).includes('marked found'));
    await page.click('.toast-action');
    check(`${tag}: Undo restores it`, (await page.textContent('[data-testid="done-count"]')) === '0');

    // A watch with no map position says so.
    await page.goto(page.url().replace(/#.*/, `${LIST}/lw-bg-ark-royal-quantum-vr-gamer`));
    await page.waitForSelector('dialog.sheet[open]');
    const vr = await page.textContent('.sheet');
    check(`${tag}: disputed watch shows the conflict and has no marker`, vr.includes('Guides disagree') && vr.includes('No map position yet') && (await page.$('.sheet a.btn-map')) === null);
    if (width === 402) {
      await page.goto(page.url().replace(/#.*/, `${LIST}/lw-novak-laurent-haute-grandeur-platinum-red`));
      await page.waitForSelector('dialog.sheet[open]');
      check('the stranger encounter is flagged missable', (await page.textContent('.sheet .acquisition')).includes('Missable'));
      await shot(page, 'luxury-watches-phone-402-missable');
    }
    await page.close();
  }
}
