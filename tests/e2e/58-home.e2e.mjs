// Home: Your next adventure shortcuts, Completionist stats and Settings ›
// Data coverage (#58). Runs against the production build at /.
export const title = 'Home: next adventure and completionist stats';

const PROGRESS = 'gta6cc.production.progress';
const PREFS = 'gta6cc.production.prefs';

async function allIds(page) {
  return page.evaluate(async () => {
    const idx = await (await fetch('data/catalog.json')).json();
    const out = {};
    for (const c of idx.collections) out[c.id] = (await (await fetch(`data/${c.file}`)).json()).items.map((it) => it.id);
    return out;
  });
}

async function seed(page, { items = {}, prefs = null }) {
  await page.evaluate(([pk, fk, it, pr]) => {
    localStorage.setItem(pk, JSON.stringify({ schema: 1, items: it, updatedAt: new Date().toISOString() }));
    if (pr) localStorage.setItem(fk, JSON.stringify({ schema: 1, ...pr }));
    else localStorage.removeItem(fk);
  }, [PROGRESS, PREFS, items, prefs]);
}

const text = (page, sel) => page.innerText(sel).then((t) => (t || '').replace(/\s+/g, ' ').trim());
const goHome = async (page) => { await page.goto(page.url().replace(/#.*/, '#/')); await page.reload(); await page.waitForSelector('.view-home'); };
const toShortcuts = (page) => page.evaluate(() => document.querySelector('[aria-label="Your next adventure"]').scrollIntoView({ block: 'start' }));

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  // New player, nothing collected.
  const page = await newPage({ width: 402, scale: 2 });
  await page.waitForSelector('.view-home [data-shortcut]');
  const ids = await allIds(page);
  const total = Object.values(ids).flat().length;
  const N = Object.values(ids).filter((l) => l.length).length;
  check('the old At a glance section is gone', !(await page.textContent('.view-home')).includes('At a glance') && (await page.$('.grid-stats')) === null);
  check('reported and mapped spot counts are no longer on Home', !/Reported spots|Spots on the map/.test(await page.textContent('.view-home')));
  const sections = await page.$$eval('.view-home .section-title', (e) => e.map((x) => x.textContent));
  check('Home keeps Collections and Goals, then Your next adventure and Completionist stats',
    sections.join('|').startsWith('Collections|') && sections.indexOf('Your next adventure') > sections.indexOf('Collections') && sections.indexOf('Completionist stats') === sections.indexOf('Your next adventure') + 1, sections.join(', '));
  check('a new player is offered a first collection', (await text(page, '[data-shortcut="continue"]')).startsWith('Start collecting') && (await page.getAttribute('[data-shortcut="continue"]', 'href')) === '#/checklist/randys-wish-list');
  check('Explore Leonida opens the map filtered to what is left', (await page.getAttribute('[data-shortcut="explore"]', 'href')) === '#/map?show=remaining');
  check("Don't miss a thing opens Missables", (await page.getAttribute('[data-shortcut="missables"]', 'href')) === '#/missables' && (await text(page, '[data-shortcut="missables"]')).includes('set your chapter'));
  check('shortcuts are in journey order', (await page.$$eval('[data-shortcut]', (e) => e.map((x) => x.dataset.shortcut))).join() === 'explore,missables,continue');
  check('the old Before you move on section folded into the shortcut', !sections.includes('Before you move on'));
  check('collections finished is 0 of all for a new player', (await text(page, '[data-stat="collections"]')).startsWith(`0 of ${N}`));
  check('items this week starts at 0', (await text(page, '[data-stat="week"]')).startsWith('0 Items this week'));
  check('the first milestone is 10 items', (await text(page, '[data-stat="milestone"]')).includes('your first 10 items') && (await text(page, '[data-stat="milestone"]')).includes('10 to go'));
  check('the Home caveat links to Data coverage', (await page.getAttribute('[data-testid="home-caveat"] a', 'href')) === '#/settings?section=coverage');
  check('no horizontal overflow at 402px', await noHorizontalOverflow(page));
  const small = await smallTargets(page, '.view-home a');
  check('shortcuts and cards are at least 44px', small.length === 0, small.join(', '));
  await toShortcuts(page);
  await shot(page, 'home-58-phone-402-new-player');

  // Explore Leonida turns on Hide completed on the map.
  await page.click('[data-shortcut="explore"]');
  await page.waitForSelector('.map-chips .chip');
  check('the map arrives with Hide completed on', (await page.getAttribute('.map-chips .chip:first-child', 'aria-pressed')) === 'true' && (await page.evaluate(() => location.hash)) === '#/map?show=remaining');

  await page.goBack();
  await page.waitForSelector('[data-shortcut="missables"]');
  await page.click('[data-shortcut="missables"]');
  await page.waitForSelector('.view-missables');
  check('the Missables shortcut lands on Missables', (await page.evaluate(() => location.hash)) === '#/missables');

  // Partial progress: a finished collection this week, two older cars, and the
  // last opened collection (Book swaps) now finished.
  const now = new Date().toISOString();
  const old = new Date(Date.now() - 40 * 86400000).toISOString();
  const partial = Object.fromEntries([...ids['book-swaps'].map((id) => [id, { done: true, at: now }]),
    [ids['randys-wish-list'][0], { done: true, at: old }], [ids['randys-wish-list'][1], { done: true, at: old }],
    [`${ids['randys-wish-list'][2]}::fee-paid`, { done: true, at: now }]]);
  await seed(page, { items: partial, prefs: { lastCollection: 'book-swaps' } });
  await goHome(page);
  check('a finished collection counts', (await text(page, '[data-stat="collections"]')).startsWith(`1 of ${N}`));
  check('items this week count completions since Monday, once each', /^7 Items this week/.test(await text(page, '[data-stat="week"]')), await text(page, '[data-stat="week"]'));
  check('the milestone shows how many are left', (await text(page, '[data-stat="milestone"]')).includes('1 to go'));
  check('a finished last collection moves on to the latest unfinished one', (await text(page, '[data-shortcut="continue"]')).startsWith('Continue collecting') && (await text(page, '[data-shortcut="continue"]')).includes("Randy's cars"));
  await toShortcuts(page);
  await shot(page, 'home-58-phone-402-partial');

  // Opening a collection makes it the one to continue.
  await page.click('[data-collection="style-magazines"]');
  await page.waitForSelector('#q');
  await page.goto(page.url().replace(/#.*/, '#/'));
  await page.waitForSelector('[data-shortcut="continue"]');
  check('the last opened collection is the one to continue', (await page.getAttribute('[data-shortcut="continue"]', 'href')) === '#/checklist/style-magazines');

  // Reset in Settings, Undo from Home: the stats follow without a reload.
  await page.goto(page.url().replace(/#.*/, '#/settings'));
  await page.click('[data-reset="book-swaps"]');
  await page.click('dialog[open] .btn-danger, dialog[open] button:has-text("Reset")');
  await page.waitForSelector('.toast-action');
  await page.goto(page.url().replace(/#.*/, '#/'));
  await page.waitForSelector('[data-stat="collections"]');
  check('reset updates Home', (await text(page, '[data-stat="collections"]')).startsWith(`0 of ${N}`));
  await page.click('.toast-action');
  await page.waitForFunction((n) => document.querySelector('[data-stat="collections"]').textContent.startsWith(`1 of ${n}`), N);
  check('undo updates Home straight away', (await text(page, '[data-stat="collections"]')).startsWith(`1 of ${N}`));

  // Progress replaced elsewhere (another tab; restore uses the same change event).
  const other = await page.context().newPage();
  await other.goto(page.url().replace(/#.*/, '#/settings'));
  await other.evaluate(([k]) => localStorage.setItem(k, JSON.stringify({ schema: 1, items: {}, updatedAt: new Date().toISOString() })), [PROGRESS]);
  await page.waitForFunction((n) => document.querySelector('[data-stat="collections"]').textContent.startsWith(`0 of ${n}`), N);
  check('replaced progress re-renders the stats', (await text(page, '[data-stat="week"]')).startsWith('0 '));
  await other.close();

  // Hidden collections: edition-exclusive Wyman's cars, last opened before hiding.
  await seed(page, { items: partial, prefs: { lastCollection: 'wymans-classic-cars', hideEditionExclusive: true } });
  await goHome(page);
  check('hidden collections leave the stats', (await text(page, '[data-stat="collections"]')).startsWith(`1 of ${N - 1}`));
  check('a hidden last collection is not offered', !(await page.getAttribute('[data-shortcut="continue"]', 'href')).includes('wymans'));

  // A last collection the catalog no longer has.
  await seed(page, { items: {}, prefs: { lastCollection: 'retired-collection' } });
  await goHome(page);
  check('an unknown last collection falls back to a first collection', (await page.getAttribute('[data-shortcut="continue"]', 'href')) === '#/checklist/randys-wish-list');

  // Everything complete.
  const all = Object.fromEntries(Object.values(ids).flat().map((id) => [id, { done: true, at: old }]));
  await seed(page, { items: all });
  await goHome(page);
  check('all complete: no Continue shortcut', (await page.$('[data-shortcut="continue"]')) === null);
  check('all complete: the map shortcut says so', (await text(page, '[data-shortcut="explore"]')).includes('Everything on the map is done'));
  check('all complete: nothing left to miss', (await text(page, '[data-shortcut="missables"]')).includes('Nothing left to miss'));
  check('all complete: milestone row celebrates', (await text(page, '[data-stat="milestone"]')).includes('Every tracked item complete'));
  check('all complete: every collection finished', (await text(page, '[data-stat="collections"]')).startsWith(`${N} of ${N}`));
  await toShortcuts(page);
  await shot(page, 'home-58-phone-402-all-complete');

  // Settings › Data coverage keeps the counts that left Home.
  await page.goto(page.url().replace(/#.*/, '#/settings?section=coverage'));
  await page.waitForSelector('#coverage');
  const spots = Number(await text(page, '[data-testid="coverage-spots"]'));
  const mapped = Number(await text(page, '[data-testid="coverage-mapped"]'));
  check('Data coverage shows reported and mapped spots', spots >= total && mapped > 0 && mapped <= spots, `${spots} / ${mapped}`);
  check('Data coverage lists every visible collection', (await page.$$('#coverage [data-coverage]')).length === N);
  check('source credits are still in Settings', (await page.$('#sources')) !== null && (await page.$('[data-testid="required-credits"]')) !== null);
  await page.waitForTimeout(300);
  await shot(page, 'home-58-phone-402-coverage');
  await page.context().close();

  // 320px and desktop.
  for (const width of [320, 1280]) {
    const p = await newPage({ width, height: width > 760 ? 900 : 700, scale: 2 });
    await p.waitForSelector('[data-shortcut]');
    await seed(p, { items: partial });
    await goHome(p);
    check(`no horizontal overflow at ${width}px`, await noHorizontalOverflow(p));
    if (width > 760) {
      const tops = await p.$$eval('[data-shortcut]', (e) => e.map((x) => Math.round(x.getBoundingClientRect().top)));
      check('desktop lays shortcuts out in a row', new Set(tops).size === 1, tops.join(','));
    }
    await toShortcuts(p);
    await shot(p, `home-58-${width > 760 ? 'desktop' : 'phone'}-${width}`);
    check(`no console errors at ${width}px`, p.errors.length === 0, p.errors.join(' | '));
    await p.context().close();
  }
  check('no console errors at 402px', page.errors.length === 0, page.errors.join(' | '));
}
