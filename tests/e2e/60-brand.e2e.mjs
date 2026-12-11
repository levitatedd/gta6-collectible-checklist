export const title = 'atlasVI branding (header, hero, icons, metadata)';

const WIDTHS = [320, 360, 390, 402, 430, 1280];

// Fetches a same-origin asset from the page and reports its status, type and,
// for images, the decoded size.
const probe = (page, url) => page.evaluate(async (u) => {
  const res = await fetch(u);
  const type = res.headers.get('content-type') || '';
  let size = null;
  if (res.ok && type.startsWith('image/')) {
    const bmp = await createImageBitmap(await res.blob()).catch(() => null);
    size = bmp ? `${bmp.width}x${bmp.height}` : null;
  }
  return { status: res.status, type, size };
}, url);

export default async function ({ page: newPage, check, shot, noHorizontalOverflow }) {
  for (const width of WIDTHS) {
    const page = await newPage({ width, height: width < 760 ? 874 : 860, hash: '#/home' });
    await page.waitForSelector('.view-home .hero-logo');
    await page.waitForFunction(() => [...document.querySelectorAll('.brand-wordmark, .hero-logo')].every((i) => i.complete && i.naturalWidth > 0));
    const m = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const wm = box('.brand-wordmark');
      const logo = box('.hero-logo');
      const hero = box('.hero');
      return { wm: [wm.left, wm.right, wm.height], logo: [logo.left, logo.right, logo.width, logo.height], hero: [hero.left, hero.right], vw: innerWidth };
    });
    check(`${width}px: wordmark is visible and inside the header`, m.wm[2] >= 20 && m.wm[0] >= 0 && m.wm[1] <= m.vw, JSON.stringify(m.wm));
    check(`${width}px: hero logo keeps its 3:2 shape`, Math.abs(m.logo[2] / m.logo[3] - 1.5) < 0.02, JSON.stringify(m.logo));
    check(`${width}px: hero logo sits inside the hero card`, m.logo[0] >= m.hero[0] - 1 && m.logo[1] <= m.hero[1] + 1);
    check(`${width}px: no horizontal overflow`, await noHorizontalOverflow(page));
    check(`${width}px: no console or CSP errors`, page.errors.length === 0, page.errors.join(' | '));
    if (width < 760) {
      const order = await page.evaluate(() => {
        const y = (s) => document.querySelector(s).getBoundingClientRect().top;
        return y('.hero-logo') < y('.hero-title') && y('.hero-title') < y('.hero-stats');
      });
      check(`${width}px: logo sits above the progress on phones`, order);
    } else {
      const beside = await page.evaluate(() => document.querySelector('.hero-logo').getBoundingClientRect().left > document.querySelector('.hero-stats').getBoundingClientRect().right);
      check('desktop: logo sits beside the progress, replacing the sunset circle', beside);
      check('desktop: the decorative sunset circle is gone', await page.evaluate(() => getComputedStyle(document.querySelector('.hero'), '::after').content === 'none'));
    }
    await page.context().close();
  }

  const page = await newPage({ width: 402, scale: 2, hash: '#/home' });
  await page.waitForSelector('.view-home .hero-logo');
  check('header wordmark reads atlasVI to screen readers', (await page.getAttribute('.brand-wordmark', 'alt')) === 'atlasVI' && (await page.getAttribute('.brand', 'aria-label')) === 'atlasVI home');
  check('header keeps the unofficial GTA VI subtitle', /GTA VI.*unofficial/.test(await page.textContent('.brand-sub')));
  check('the old COLLECTIBLES heading is gone', (await page.$('.brand-name')) === null);
  check('page title says atlasVI', (await page.title()) === 'Home · atlasVI');
  const head = await page.evaluate(() => ({
    icons: [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')].map((l) => l.getAttribute('href')),
    app: document.querySelector('meta[name="application-name"]')?.content,
  }));
  check('application name is atlasVI', head.app === 'atlasVI');
  check('icon and manifest links are relative (work under /staging/)', head.icons.length === 4 && head.icons.every((h) => !h.startsWith('/')), head.icons.join(', '));
  await shot(page, 'phone-402-brand-home');
  await page.click('.tab[data-tab="settings"]');
  await page.waitForSelector('[data-testid="app-version"]');
  const about = await page.evaluate(() => document.querySelector('.view').textContent);
  check('Settings About names atlasVI and keeps the not-affiliated disclaimer', /atlasVI is an unofficial fan-made companion/.test(about) && /Not affiliated with or endorsed by Rockstar Games/.test(about));
  await page.context().close();

  // Both deployment base paths serve every brand asset at its real size.
  for (const base of ['/', '/staging/']) {
    const p = await newPage({ width: 402, base, hash: '#/home' });
    const expected = {
      'img/brand/favicon.svg': ['image/svg+xml', '512x512'],
      'img/brand/favicon-32.png': ['image/png', '32x32'],
      'img/brand/apple-touch-icon.png': ['image/png', '180x180'],
      'img/brand/icon-192.png': ['image/png', '192x192'],
      'img/brand/icon-512.png': ['image/png', '512x512'],
      'img/brand/logo-wordmark.svg': ['image/svg+xml', null],
      'img/brand/logo-full-640.webp': ['image/webp', '640x427'],
      'img/brand/logo-full-1024.webp': ['image/webp', '1024x683'],
      'img/brand/logo-full-1536.webp': ['image/webp', '1536x1024'],
    };
    for (const [url, [type, size]] of Object.entries(expected)) {
      const r = await probe(p, url);
      check(`${base}: ${url} loads as ${type}${size && !type.includes('svg') ? ` at ${size}` : ''}`, r.status === 200 && r.type.startsWith(type) && (type.includes('svg') || r.size === size), JSON.stringify(r));
    }
    const manifest = await p.evaluate(async () => (await fetch('manifest.webmanifest')).json());
    // Staging installs as its own app (#9): "atlasVI Stg" with its own id.
    check(`${base}: manifest names the app atlasVI and stays in its own folder`, manifest.short_name === (base === '/' ? 'atlasVI' : 'atlasVI Stg') && manifest.id === './' && manifest.start_url === './' && manifest.scope === './');
    check(`${base}: header shows the brand without errors`, (await p.$('.brand-wordmark')) !== null && p.errors.length === 0, p.errors.join(' | '));
    await p.context().close();
  }

  const desktop = await newPage({ width: 1280, height: 860, hash: '#/home' });
  await desktop.waitForSelector('.view-home .hero-logo');
  await shot(desktop, 'desktop-brand-home');
  await desktop.context().close();
}
