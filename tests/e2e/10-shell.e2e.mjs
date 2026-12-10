export const title = 'App shell and navigation';

const WIDTHS = [320, 360, 390, 402, 430];

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  for (const width of WIDTHS) {
    const page = await newPage({ width });
    for (const tab of ['home', 'checklist', 'settings']) {
      await page.goto(page.url().replace(/#.*$/, '') + `#/${tab}`);
      await page.waitForSelector('.view');
      check(`${width}px ${tab}: no horizontal overflow`, await noHorizontalOverflow(page));
      const small = await smallTargets(page);
      check(`${width}px ${tab}: touch targets at least 44px`, small.length === 0, small.join(', '));
    }
    check(`${width}px: no console or CSP errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }

  const page = await newPage({ width: 402, scale: 2 });
  const tabs = await page.$$eval('.tab', (els) => els.map((e) => e.textContent.trim()));
  check('bottom navigation shows Home, Checklist and Settings', JSON.stringify(tabs.slice(0, 2)) === '["Home","Checklist"]' && tabs.at(-1) === 'Settings', tabs.join(','));
  check('Home is the current tab on load', (await page.getAttribute('.tab[data-tab="home"]', 'aria-current')) === 'page');
  await shot(page, 'phone-402-home');
  await page.click('.tab[data-tab="settings"]');
  await page.waitForSelector('[data-testid="app-version"]');
  check('tapping Settings marks it current', (await page.getAttribute('.tab[data-tab="settings"]', 'aria-current')) === 'page');
  check('Home is no longer current', (await page.getAttribute('.tab[data-tab="home"]', 'aria-current')) === null);
  check('production build shows its version', (await page.textContent('[data-testid="app-version"]')) === '0.0.0');
  check('production build has no environment badge', (await page.$('.env-badge')) === null);
  await page.waitForSelector('.whats-new :is(.release, p)');
  await shot(page, 'phone-402-settings');
  await page.goBack();
  await page.waitForSelector('.view-home');
  check('browser Back returns to Home', (await page.getAttribute('.tab[data-tab="home"]', 'aria-current')) === 'page');

  // Keyboard: Tab reaches the skip link first, and it moves focus to the content.
  await page.reload();
  await page.waitForSelector('.view-home');
  await page.keyboard.press('Tab');
  check('first Tab focuses "Skip to content"', (await page.evaluate(() => document.activeElement.textContent)) === 'Skip to content');
  await page.keyboard.press('Enter');
  check('skip link moves focus to the main content', (await page.evaluate(() => document.activeElement.id)) === 'view');
  await page.context().close();

  const staging = await newPage({ width: 402, base: '/staging/', hash: '#/settings' });
  await staging.waitForSelector('[data-testid="app-version"]');
  check('staging under /staging/ loads its own scripts and styles', staging.errors.length === 0, staging.errors.join(' | '));
  check('staging shows a STAGING badge', (await staging.textContent('.env-badge')).toLowerCase() === 'staging');
  check('staging shows its -staging version', (await staging.textContent('[data-testid="app-version"]')) === '0.0.0-staging');
  await staging.context().close();

  const desktop = await newPage({ width: 1280, height: 860 });
  check('desktop: no horizontal overflow', await noHorizontalOverflow(desktop));
  const navBox = await desktop.$eval('.tabbar', (el) => el.getBoundingClientRect().width);
  check('desktop: navigation is a compact floating bar', navBox < 900, `${navBox}px`);
  await shot(desktop, 'desktop-home');
  await desktop.context().close();
}
