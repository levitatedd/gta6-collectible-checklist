// Location guides and spoiler controls (#6): chapter-aware hiding, collapsed
// unlock notes, and story spoilers. Uses the test-only fixture at /fixture/.
export const title = 'Spoiler controls and unlock notes';

const LIST = '#/checklist/test-contracts';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, scale: 2, base: '/fixture/', hash: '#/settings' });
  await page.waitForSelector('#settings-chapter');
  check('Settings offers a chapter picker, unset by default', (await page.inputValue('#settings-chapter')) === '');
  check('the picker only offers chapters the data mentions', (await page.$$eval('#settings-chapter option', (o) => o.length)) === 6, 'Not set + chapters 1–5');
  check('hiding later chapters is on by default', await page.isChecked('#hide-later'));
  await page.selectOption('#settings-chapter', '2');
  await shot(page, 'phone-402-story-progress');

  await page.goto(page.url().replace(/#.*/, LIST));
  await page.waitForSelector('.item[data-item="tc-all-scans"]');
  const row = await page.textContent('.item[data-item="tc-all-scans"]');
  check('an item from a later chapter is masked in the list', row.includes('Later chapter') && !row.includes('All scans item'), row);
  check('the result line counts it as hidden', (await page.textContent('.result-line')).includes('hidden'));
  await page.fill('#q', 'all scans');
  check('search does not reveal a later-chapter item', (await page.$$eval('.item', (e) => e.length)) === 0);
  await page.fill('#q', '');
  check('items from this chapter or earlier stay visible', (await page.textContent('.item[data-item="tc-no-marker"]')).includes('No marker item'));

  await page.click('.item[data-item="tc-all-scans"] .item-main');
  await page.waitForSelector('dialog.sheet[open]');
  check('details explain why it is hidden', (await page.textContent('.sheet .spoiler-card')).includes('from chapter 3'));
  check('no location details leak while hidden', (await page.$('.sheet .spawn')) === null);
  await page.click('.sheet .spoiler-card button');
  check('Show reveals just this item', (await page.textContent('.sheet')).includes('All scans item') && (await page.$('.sheet .spawn')) !== null);
  await page.keyboard.press('Escape');
  await page.waitForFunction((l) => location.hash === l, LIST);

  // Moving on to a later chapter shows it without a reveal.
  await page.goto(page.url().replace(/#.*/, '#/settings'));
  await page.selectOption('#settings-chapter', '3');
  await page.goto(page.url().replace(/#.*/, LIST));
  await page.waitForSelector('.item[data-item="tc-all-scans"]');
  check('reaching the item\'s chapter shows it', (await page.textContent('.item[data-item="tc-all-scans"]')).includes('All scans item'));
  await page.context().close();

  // Collection unlock notes are collapsed.
  const randy = await newPage({ width: 402, scale: 2, hash: '#/checklist/randys-wish-list' });
  await randy.waitForSelector('.unlock-details');
  check('unlock notes are collapsed by default', (await randy.getAttribute('.unlock-details', 'open')) === null);
  await randy.click('.unlock-details > summary');
  check('unlock notes open on tap', (await randy.textContent('.unlock-details')).includes('Key Cloner'));
  const small = await smallTargets(randy, '.unlock-details summary');
  check('the unlock toggle is at least 44px', small.length === 0, small.join(', '));
  check('no horizontal overflow', await noHorizontalOverflow(randy));
  await shot(randy, 'phone-402-unlock-notes');
  // Story spoilers still need their own reveal.
  await randy.goto(randy.url().replace(/#.*/, '#/checklist/randys-wish-list/rwl-truffade-thrax'));
  await randy.waitForSelector('dialog.sheet[open]');
  check('story spoilers keep their own message', (await randy.textContent('.sheet .spoiler-card')).includes('gives away part of the story'));
  check('no console or CSP errors', randy.errors.length === 0, randy.errors.join(' | '));
  await randy.context().close();

  const desk = await newPage({ width: 1280, height: 900, base: '/fixture/', hash: '#/settings' });
  await desk.waitForSelector('#settings-chapter');
  await desk.$eval('#settings-chapter', (el) => el.scrollIntoView({ block: 'center' }));
  await shot(desk, 'desktop-story-progress');
  await desk.context().close();
}
