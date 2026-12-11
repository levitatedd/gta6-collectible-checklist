// Missables (#29) on the test-only fixture at /fixture/: chapter boundaries,
// permanent vs temporary, spoiler-safe later chapters and shared progress.
export const title = 'Missables tracker';

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, scale: 2, base: '/fixture/', hash: '#/checklist' });
  await page.waitForSelector('[data-missables]');
  check('the Checklist links to Missables', (await page.textContent('[data-missables]')).includes('set your chapter'));
  await page.click('[data-missables]');
  await page.waitForSelector('.view-missables');
  check('Missables keeps the Checklist tab current', (await page.getAttribute('.tab[data-tab="checklist"]', 'aria-current')) === 'page');
  check('without a chapter, everything is listed with a prompt', (await page.textContent('.view-missables')).includes('Set your chapter above'));

  await page.selectOption('#missables-chapter', '4');
  const stage = (id) => page.getAttribute(`[data-missable="${id}"]`, 'data-stage');
  check('chapter 4: a copy only in chapter 4 is a last chance', (await stage('tc-all-scans--pier')) === 'last-chance');
  check('chapter 4: an item open until chapter 5 is still open', (await stage('tc-all-scans')) === 'open');
  check('temporary and permanent windows are told apart', (await page.textContent('[data-missable="tc-all-scans--pier"]')).includes('Temporarily unavailable')
    && (await page.textContent('[data-missable="tc-all-scans"]')).includes('Missable'));
  const small = await smallTargets(page, '.view-missables button, .view-missables a, .view-missables select');
  check('controls are at least 44px', small.length === 0, small.join(', '));
  check('no horizontal overflow at 402px', await noHorizontalOverflow(page));
  await shot(page, 'phone-402-missables');

  await page.selectOption('#missables-chapter', '5');
  check('chapter 5: the item is now a last chance', (await stage('tc-all-scans')) === 'last-chance');
  check('chapter 5: a passed temporary window says it comes back', (await stage('tc-all-scans--pier')) === 'closed'
    && (await page.textContent('[data-missable="tc-all-scans--pier"]')).includes('comes back later'));

  // Ticking here is the same tick as in the collection.
  await page.click('[data-missable="tc-all-scans"] .toggle');
  check('marking done from Missables updates the row', (await page.getAttribute('[data-missable="tc-all-scans"] .toggle', 'aria-pressed')) === 'true');
  await page.goto(page.url().replace(/#.*/, '#/checklist/test-contracts'));
  await page.waitForSelector('.view-collection');
  check('… and the collection shows it done', (await page.textContent('[data-testid="done-count"]')) === '1');
  await page.goto(page.url().replace(/#.*/, '#/missables'));
  await page.waitForSelector('.view-missables');
  await page.click('.view-missables .chip');
  check('Hide completed removes done items', (await page.$('[data-missable="tc-all-scans"]')) === null);
  await page.click('.view-missables .chip');

  // Earlier chapter: later items are hidden and collapsed.
  await page.selectOption('#missables-chapter', '2');
  check('chapter 2: later windows sit in a collapsed group', (await page.getAttribute('.later-details', 'open')) === null);
  check('later items keep their names hidden', !(await page.textContent('[data-stage="later"]')).includes('All scans item')
    && (await page.textContent('[data-stage="later"]')).includes('Later chapter'));
  check('no console or CSP errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  const desk = await newPage({ width: 1280, height: 900, base: '/fixture/', hash: '#/missables' });
  await desk.waitForSelector('#missables-chapter');
  await desk.selectOption('#missables-chapter', '4');
  await shot(desk, 'desktop-missables');
  await desk.context().close();
  await shipped({ page: newPage, check, shot });
}

// Shipped data: choice-based missables show without a chapter window.
export async function shipped({ page: newPage, check, shot }) {
  const p = await newPage({ width: 402, scale: 2, hash: '#/missables' });
  await p.waitForSelector('.view-missables');
  check('shipped catalog: Missables lists at least one entry', (await p.$$eval('[data-missable]', (e) => e.length)) > 0);
  await shot(p, 'phone-402-missables-shipped');
  await p.context().close();
}
