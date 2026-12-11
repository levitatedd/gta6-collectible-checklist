// Sources live in Settings (#23): collapsed by default, grouped and
// deduplicated, with required credits always visible.
export const title = 'Sources in Settings';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, scale: 2, hash: '#/checklist/randys-wish-list/rwl-bravado-banshee' });
  await page.waitForSelector('dialog.sheet[open]');
  await page.click('.sheet [data-sources-link]');
  await page.waitForSelector('#sources[open]');
  check('the link from a details sheet opens Settings with sources expanded', page.url().includes('#/settings'));
  check('no sheet is left open over Settings', (await page.$('dialog.sheet[open]')) === null);

  await page.context().close();

  const page2 = await newPage({ width: 402, scale: 2, hash: '#/settings' });
  await page2.waitForSelector('#sources');
  check('the sources list is collapsed by default', (await page2.getAttribute('#sources', 'open')) === null);
  const credits = await page2.textContent('[data-testid="required-credits"]');
  check('required credits stay visible while collapsed: GTADB CC BY 4.0, Rockstar, NiaDB', credits.includes('GTADB') && credits.includes('CC BY 4.0') && credits.includes('Rockstar') && credits.includes('NiaDB'));
  check('the disclosure says how many sources there are', /\d+ guides/.test(await page2.textContent('#sources > summary')));
  await shot(page2, 'phone-402-sources-collapsed');

  // Keyboard: focus the summary and press Enter.
  await page2.focus('#sources > summary');
  await page2.keyboard.press('Enter');
  check('the disclosure opens from the keyboard', (await page2.getAttribute('#sources', 'open')) !== null);
  const links = await page2.$$eval('#sources .sources a', (a) => a.map((x) => x.href));
  check('every source is listed once', links.length === new Set(links).size && links.length >= 10, `${links.length}`);
  check('sources are grouped by collection', (await page2.textContent('#sources .source-group h3')).includes("Randy's Wish List"));
  check('source links open in a new tab safely', (await page2.$$eval('#sources .sources a', (a) => a.every((x) => x.target === '_blank' && x.rel.includes('noopener')))));
  const small = await smallTargets(page2, '#sources summary, #sources a');
  check('the disclosure and source links are at least 44px', small.length === 0, small.slice(0, 4).join(', '));
  check('settings: no horizontal overflow at 402px', await noHorizontalOverflow(page2));
  await page2.$eval('#sources', (d) => d.scrollIntoView());
  await shot(page2, 'phone-402-sources-expanded');
  await page2.keyboard.press('Enter');
  check('… and closes again', (await page2.getAttribute('#sources', 'open')) === null);
  check('no console or CSP errors', page2.errors.length === 0, page2.errors.join(' | '));
  await page2.context().close();

  const narrow = await newPage({ width: 320, hash: '#/settings' });
  await narrow.waitForSelector('#sources');
  await narrow.click('#sources > summary');
  check('settings: no horizontal overflow at 320px with sources open', await noHorizontalOverflow(narrow));
  await narrow.context().close();

  const desk = await newPage({ width: 1280, height: 900, hash: '#/settings?section=sources' });
  await desk.waitForSelector('#sources[open]');
  await desk.waitForTimeout(300);
  await shot(desk, 'desktop-sources');
  await desk.context().close();
}
