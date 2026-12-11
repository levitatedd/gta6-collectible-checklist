// Location map buttons (#65): one precision-aware wording for every
// collection, no repeated landmark/verification prose, and a plain
// unavailable state for spots without a position. Runs against production.
export const title = 'Location map buttons: precision-aware labels';

const EXACT = 'Show Location On Map';
const APPROX = 'Show Approx. Location On Map';

// Randy's Toros has landmark, area and unmapped spots. The shipped data has
// no `exact` position yet, so this test serves a copy where one alternate
// spot is exact. That exercises every state in one sheet without touching
// the collection data (owned by #60).
const TOROS = 'rwl-pegassi-toros';
const TOROS_EXACT = 'rwl-pegassi-toros--downtown';
const TOROS_AREA = 'rwl-pegassi-toros--pegassi-residences';
const TOROS_LANDMARK = 'rwl-pegassi-toros--paradise-wines';
const TOROS_NONE = 'rwl-pegassi-toros--starfish-island-homes';
const VAULT = 'upl-vault-radio';
const KIT = 'wcc-reynolds-kit-car';

async function withExactSpot(page) {
  await page.route('**/data/collections/randys-wish-list.json', async (route) => {
    const res = await route.fetch();
    const data = await res.json();
    const s = data.items.find((it) => it.id === TOROS).spawns.find((sp) => sp.id === TOROS_EXACT);
    s.coords = { ...s.coords, precision: 'exact' };
    delete s.coords.landmark;
    await route.fulfill({ response: res, json: data });
  });
}

const label = (page, spawn) => page.textContent(`.sheet .spawn[data-spawn="${spawn}"] a.btn-map`).then((t) => (t || '').trim()).catch(() => null);

export default async function ({ origin, page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  for (const width of [320, 402, 1280]) {
    const tag = width < 760 ? `phone-${width}` : `desktop-${width}`;
    const page = await newPage({ width, height: width < 760 ? 874 : 900, scale: 2 });
    await withExactSpot(page);

    // Randy's Toros: exact, area, landmark and unmapped spots side by side.
    await page.goto(`${origin}/#/checklist/randys-wish-list/${TOROS}`);
    await page.reload();
    await page.waitForSelector('dialog.sheet[open] .spawn');
    check(`${tag}: an exact spot says "${EXACT}"`, (await label(page, TOROS_EXACT)) === EXACT, String(await label(page, TOROS_EXACT)));
    check(`${tag}: an area spot says "${APPROX}"`, (await label(page, TOROS_AREA)) === APPROX);
    check(`${tag}: a landmark spot says "${APPROX}"`, (await label(page, TOROS_LANDMARK)) === APPROX);
    check(`${tag}: alternate spots get the same button`, (await page.$(`.sheet .spawn[data-spawn="${TOROS_EXACT}"] .badge`)) !== null
      && (await page.textContent(`.sheet .spawn[data-spawn="${TOROS_EXACT}"]`)).includes('Alternate'));
    check(`${tag}: an unmapped spot has no map button, just a short note`, (await page.$(`.sheet .spawn[data-spawn="${TOROS_NONE}"] a.btn-map`)) === null
      && (await page.textContent(`.sheet .spawn[data-spawn="${TOROS_NONE}"] [data-map-action="none"]`)).trim() === 'No map position yet');
    const labels = await page.$$eval('.sheet a.btn-map', (els) => [...new Set(els.map((e) => e.textContent.trim()))]);
    check(`${tag}: only the two standard labels appear`, labels.every((l) => l === EXACT || l === APPROX), labels.join(', '));
    const sheetText = await page.textContent('.sheet');
    check(`${tag}: no "Not yet checked in-game" footer`, !/checked in-game/i.test(sheetText));
    check(`${tag}: no landmark/nearby explanation`, !/is nearby|on the landmark/i.test(sheetText) && (await page.$('.sheet .map-action-note')) === null);
    check(`${tag}: guide counts, hints and completion stay`, sheetText.includes('guide') && (await page.$('.sheet .spawn-hint')) !== null && (await page.$('.sheet .btn-done')) !== null);
    const boxes = await page.$$eval('.sheet a.btn-map', (els) => els.map((e) => { const r = e.getBoundingClientRect(); const p = e.closest('.spawn').getBoundingClientRect(); return { h: r.height, left: r.left, right: r.right, pr: p.right + 0.5, pl: p.left - 0.5, vw: window.innerWidth }; }));
    check(`${tag}: map buttons fit inside their spot card`, boxes.every((b) => b.left >= b.pl && b.right <= b.pr && b.right <= b.vw), JSON.stringify(boxes[0]));
    check(`${tag}: map buttons are at least 44px tall`, boxes.every((b) => b.h >= 44), boxes.map((b) => b.h).join());
    const small = await smallTargets(page, '.sheet a.btn-map');
    check(`${tag}: no small map buttons`, small.length === 0, small.join(' | '));
    check(`${tag}: no horizontal overflow`, await noHorizontalOverflow(page));
    check(`${tag}: buttons have descriptive accessible names`, (await page.getAttribute(`.sheet a.btn-map[data-map-action="${TOROS_AREA}"]`, 'aria-label')) === `${APPROX}: ${await page.textContent(`.sheet .spawn[data-spawn="${TOROS_AREA}"] .spawn-place`)}`);
    await page.$eval(`.sheet .spawn[data-spawn="${TOROS_EXACT}"]`, (el) => el.scrollIntoView({ block: 'center' }));
    await shot(page, `map-buttons-${tag}-toros`);

    // The button focuses that spot on the map; Back returns to the details.
    await page.click(`.sheet a.btn-map[data-map-action="${TOROS_EXACT}"]`);
    await page.waitForSelector('.map-card:not([hidden])');
    check(`${tag}: the button focuses the chosen spot`, page.url().includes(`spot=${TOROS_EXACT}`) && (await page.textContent('.map-card')).includes('Toros'));
    check(`${tag}: the map card marks an exact spot as exact`, (await page.textContent('.map-card .map-action-note')).trim() === 'Exact location');
    await page.click('.map-card [data-map-back]');
    await page.waitForSelector('dialog.sheet[open] .spawn');
    check(`${tag}: Back returns to the details`, page.url().endsWith(`/${TOROS}`));

    // The Vault Radio (reference sheet) and Wyman's Kit Car: other collection types.
    await page.goto(`${origin}/#/checklist/unique-playlists/${VAULT}`);
    await page.waitForSelector(`dialog.sheet[open] .spawn[data-spawn="${VAULT}--the-vault"]`);
    check(`${tag}: The Vault Radio uses the standard approximate label`, (await label(page, `${VAULT}--the-vault`)) === APPROX);
    check(`${tag}: The Vault Radio drops the "playlist is nearby" sentence`, !/nearby|checked in-game/i.test(await page.textContent('.sheet')));
    await shot(page, `map-buttons-${tag}-vault-radio`);
    await page.goto(`${origin}/#/checklist/wymans-classic-cars/${KIT}`);
    await page.waitForSelector(`dialog.sheet[open] .spawn[data-spawn="${KIT}--willies-service-center"]`);
    check(`${tag}: Wyman's scans use the standard labels`, (await page.$$eval('.sheet a.btn-map', (els) => els.map((e) => e.textContent.trim()))).every((l) => l === APPROX)
      && (await page.$$('.sheet [data-map-action="none"]')).length === 0);
    check(`${tag}: no console or CSP errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }
}
