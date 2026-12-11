// Unique Playlists (#26): one completion per playlist, per-flyer ticks for the
// "all four flyers" playlist, and markers only at cited landmarks.
export const title = 'Unique Playlists collection';

const LIST = '#/checklist/unique-playlists';
const SNIPER = 'upl-sniper-of-la-perle';
const JACK = `${SNIPER}--jack-of-hearts`;
const ZOLA = `${SNIPER}--aunt-zolas-soul-food`;

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets, origin }) {
  for (const width of [402, 1280]) {
    const tag = width < 760 ? 'phone-402' : 'desktop';
    const page = await newPage({ width, height: width < 760 ? 874 : 900, scale: 2, hash: LIST });
    await page.waitForSelector('.view-collection .item');
    check(`${tag}: both playlists are listed`, (await page.$$eval('.item', (e) => e.length)) === 2);
    check(`${tag}: the total is labelled as reported`, /reported|not been confirmed/i.test(await page.textContent('.view-collection')));
    check(`${tag}: no horizontal overflow on the list`, await noHorizontalOverflow(page));
    await shot(page, `unique-playlists-${tag}-list`);

    await page.click(`.item[data-item="${SNIPER}"] .item-main`);
    await page.waitForSelector('dialog.sheet[open]');
    const sheet = () => page.textContent('.sheet');
    check(`${tag}: the sheet asks for all four flyers`, (await sheet()).includes('Find all 4 posters · 0 found'));
    check(`${tag}: the Jack of Hearts flyer shows its Chapter 3 gate`, /chapter 3/i.test(await page.textContent(`.sheet .spawn[data-spawn="${JACK}"]`)));
    check(`${tag}: a landmark flyer offers "Show Approx. Location On Map"`, ((await page.textContent(`.sheet .spawn[data-spawn="${JACK}"] a.btn-map`)) || '').trim() === 'Show Approx. Location On Map');
    check(`${tag}: a flyer without a position says so`, (await page.textContent(`.sheet .spawn[data-spawn="${ZOLA}"]`)).includes('No map position yet')
      && (await page.$(`.sheet .spawn[data-spawn="${ZOLA}"] a.btn-map`)) === null);

    await page.click(`.sheet .step-tick[data-step="${ZOLA}"]`);
    check(`${tag}: ticking a flyer counts it`, (await sheet()).includes('1 found'));
    check(`${tag}: a flyer tick does not unlock the playlist`, (await page.textContent('[data-testid="done-count"]')) === '0');
    const small = await smallTargets(page, '.sheet button, .sheet .btn');
    check(`${tag}: sheet controls are at least 44px`, small.length === 0, small.join(', '));
    check(`${tag}: sheet has no horizontal overflow`, await noHorizontalOverflow(page));
    await shot(page, `unique-playlists-${tag}-sheet`);

    await page.click('.sheet .btn-done');
    check(`${tag}: one tap in the sheet marks the playlist unlocked`, (await page.textContent('[data-testid="done-count"]')) === '1');
    await page.click('.sheet .btn-done');
    check(`${tag}: tapping again marks it not unlocked`, (await page.textContent('[data-testid="done-count"]')) === '0');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog.sheet'));

    // From the list: one tap, then Undo from the toast.
    await page.click(`.item[data-item="${SNIPER}"] .toggle`);
    check(`${tag}: one tap on the row marks it unlocked`, (await page.textContent('[data-testid="done-count"]')) === '1');
    check(`${tag}: the toast offers Undo`, (await page.textContent('.toast')).includes('unlocked') && (await page.$('.toast-action')) !== null);
    await page.click('.toast-action');
    check(`${tag}: Undo restores it`, (await page.textContent('[data-testid="done-count"]')) === '0');

    await page.goto(`${origin}/${LIST}/${SNIPER}`);
    await page.reload();
    await page.waitForSelector('dialog.sheet[open]');
    check(`${tag}: the flyer tick survives a reload`, (await page.getAttribute(`.sheet .step-tick[data-step="${ZOLA}"]`, 'aria-pressed')) === 'true');

    // The map button lands on the Jack of Hearts marker.
    await page.click(`.sheet a.btn-map[data-map-action="${JACK}"]`);
    await page.waitForSelector('.map-card:not([hidden])');
    check(`${tag}: the map card names the flyer's place`, (await page.textContent('.map-card')).includes('Jack of Hearts'));
    check(`${tag}: the map card says the position is approximate`, (await page.textContent('.map-card .map-action-note')).includes('Approx. location'));
    await shot(page, `unique-playlists-${tag}-map`);
    check(`${tag}: no console or CSP errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }
}
