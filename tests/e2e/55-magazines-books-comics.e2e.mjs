// Reading collections (#27): Magazines, Books & Comics, Book Swaps and Style
// Magazines, at 402px and desktop widths.
export const title = 'Magazines, books, comics, book swaps and style magazines';

const MBC = '#/checklist/magazines-books-comics';
const go = (page, hash) => page.evaluate((h) => { location.hash = h; }, hash);

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  for (const width of [402, 1280]) {
    const tag = width < 760 ? 'phone-402' : 'desktop';
    const page = await newPage({ width, height: width < 760 ? 874 : 900, scale: 2 });

    // Home: the three collections and the 30 of 34 goal.
    await page.waitForSelector('[data-goal="reading-100"]');
    const listed = await page.$$eval('[data-collection]', (els) => els.map((e) => e.dataset.collection));
    check(`${tag}: Home lists the reading collections`, ['magazines-books-comics', 'book-swaps', 'style-magazines'].every((id) => listed.includes(id)), listed.join());
    const goal = await page.textContent('[data-goal="reading-100"]');
    check(`${tag}: the reading goal shows 30 needed of 34, marked reported`, goal.includes('0 of 30 needed') && /34 (items )?count towards it/.test(goal) && goal.includes('Reported'), goal);
    await page.$eval('[data-goal="reading-100"]', (el) => el.scrollIntoView({ block: 'center' }));
    await shot(page, `magazines-books-comics-${tag}-home`);

    // Collection list: 27 titles, grouped.
    await go(page, MBC);
    await page.waitForSelector('.view-collection .item');
    const rows = await page.$$eval('.item', (e) => e.length);
    check(`${tag}: the list shows 27 titles, once each`, rows === 27, `${rows}`);
    check(`${tag}: no horizontal overflow on the list`, await noHorizontalOverflow(page));
    await shot(page, `magazines-books-comics-${tag}-list`);

    // One tap marks a title read, with undo.
    const id = 'mbc-off-the-hook';
    await page.click(`.item[data-item="${id}"] .toggle`);
    check(`${tag}: one tap marks a title read`, (await page.getAttribute(`.item[data-item="${id}"] .toggle`, 'aria-pressed')) === 'true'
      && (await page.textContent('[data-testid="done-count"]')) === '1');
    check(`${tag}: the toast uses the Read verb and offers Undo`, (await page.textContent('.toast')).includes('marked read') && (await page.$('.toast-action')) !== null);
    await page.click('.toast-action');
    check(`${tag}: Undo restores not read`, (await page.textContent('[data-testid="done-count"]')) === '0');

    // Details: copies, chapter window on the story copy, map action.
    await page.click(`.item[data-item="${id}"] .item-main`);
    await page.waitForSelector('dialog.sheet[open]');
    const story = await page.textContent(`dialog.sheet[open] .spawn[data-spawn="${id}--jasons-house"]`);
    check(`${tag}: the Jason's House copy says Chapter 1 only`, story.includes('Chapter 1 only'), story);
    check(`${tag}: the open-world copy has a standard map action (#65)`, /^Show (Approx\. )?Location On Map$/.test(((await page.textContent(`dialog.sheet[open] .spawn[data-spawn="${id}--247-key-lento"] a.btn-map`)) || '').trim()));
    check(`${tag}: the Wasteland Off-Road copy now has a map action (#60)`, /^Show (Approx\. )?Location On Map$/.test(((await page.textContent(`dialog.sheet[open] .spawn[data-spawn="${id}--wasteland-off-road"] a.btn-map`)) || '').trim()));
    const small = await smallTargets(page, 'dialog.sheet[open] button, dialog.sheet[open] .btn');
    check(`${tag}: sheet controls are at least 44px`, small.length === 0, small.join(', '));
    check(`${tag}: no horizontal overflow in the sheet`, await noHorizontalOverflow(page));
    await shot(page, `magazines-books-comics-${tag}-sheet`);
    await page.keyboard.press('Escape');
    // Closing a sheet steps back to the list; let that land before navigating on.
    await page.waitForFunction(() => location.hash.split('/').length <= 3);

    // Book swaps: no markers, swap acquisition.
    await go(page, '#/checklist/book-swaps/bs-killer-prom');
    await page.waitForFunction(() => document.querySelector('dialog.sheet[open] .acquisition')?.textContent.includes('little library'));
    check(`${tag}: a book swap explains how it counts`, (await page.textContent('dialog.sheet[open] .acquisition')).includes('Putting it back is what counts'));
    check(`${tag}: this book swap has an approximate map position (#60)`, (await page.$$('dialog.sheet[open] a.btn-map')).length === 1);
    await shot(page, `magazines-books-comics-${tag}-book-swap`);
    await page.keyboard.press('Escape');
    // Closing a sheet steps back to the list; let that land before navigating on.
    await page.waitForFunction(() => location.hash.split('/').length <= 3);

    // Style magazines: scanned, per character.
    await go(page, '#/checklist/style-magazines');
    await page.waitForSelector('.view-collection .item');
    check(`${tag}: style magazines list 28`, (await page.$$eval('.item', (e) => e.length)) === 28);
    await page.click('.item[data-item="sty-pixie-cut"] .toggle');
    check(`${tag}: a style magazine is marked scanned`, (await page.textContent('.toast')).includes('marked scanned'));
    await page.click('.toast-action');
    await shot(page, `magazines-books-comics-${tag}-styles`);

    check(`${tag}: no console errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.context().close();
  }
}
