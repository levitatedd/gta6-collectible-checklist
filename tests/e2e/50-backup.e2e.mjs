// Progress backup and restore (#7): export, import with preview, merge,
// replace, undo, invalid files, clear all, and staging/production isolation.
export const title = 'Progress backup and restore';

import { readFileSync } from 'node:fs';

const A = 'rwl-bravado-banshee';
const B = 'rwl-ubermacht-cypher';
const B_RETIRED = 'rwl-bermacht-cypher'; // retired, replaced by B
const T = '2026-11-01T10:00:00.000Z';

const backupFile = (items, env = 'staging') => ({
  name: 'backup.json', mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify({ format: 'gta6cc-backup', formatVersion: 1, exportedAt: T, source: { env, version: '0.0.0', build: 'x' }, progress: { schema: 1, items, updatedAt: T } })),
});

export default async function ({ page: newPage, check, shot, noHorizontalOverflow, smallTargets }) {
  const page = await newPage({ width: 402, base: '/staging/', hash: '#/settings', scale: 2 });
  // Production progress on the same origin must never be read or written here.
  const prodRecord = JSON.stringify({ schema: 1, items: { 'prod-only': { done: true, at: T } }, updatedAt: T });
  await page.evaluate(([prod, t, a]) => {
    localStorage.setItem('gta6cc.production.progress', prod);
    localStorage.setItem('gta6cc.staging.progress', JSON.stringify({ schema: 1, items: { [a]: { done: true, at: t }, 'retired-or-future': { done: true, at: t } }, updatedAt: t }));
  }, [prodRecord, T, A]);
  await page.reload();
  await page.waitForSelector('[data-testid="backup"]');
  const card = async () => page.textContent('[data-testid="backup"]');
  const stored = async (env) => page.evaluate((e) => JSON.parse(localStorage.getItem(`gta6cc.${e}.progress`) || 'null'), env);

  check('Backup and restore section is in Settings', (await page.textContent('.view')).includes('Backup and restore'));
  check('export describes what is on this device', (await card()).includes('1 item done'));
  check('the section says backups are per environment', (await card()).includes('Staging progress only'));
  const small = await smallTargets(page, '[data-testid="backup"] button');
  check('backup buttons are at least 44px', small.length === 0, small.join(', '));
  check('no horizontal overflow', await noHorizontalOverflow(page));
  await page.$eval('[data-testid="backup"]', (el) => el.scrollIntoView({ block: 'center' }));
  await shot(page, 'backup-phone-402');

  // Export downloads the whole record, including IDs this catalog doesn't know.
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-backup="export"]')]);
  check('export file is named for the environment', /^gta6-checklist-progress-staging-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), download.suggestedFilename());
  const exported = JSON.parse(readFileSync(await download.path(), 'utf8'));
  check('export has the backup format and source', exported.format === 'gta6cc-backup' && exported.formatVersion === 1 && exported.source.env === 'staging');
  check('export holds all stored progress', Boolean(exported.progress.items[A]) && Boolean(exported.progress.items['retired-or-future']) && !exported.progress.items['prod-only']);

  // Invalid file: plain error, nothing changes.
  await page.setInputFiles('#backup-file', { name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await page.waitForSelector('[data-backup="status"] [role="alert"]');
  check('an invalid file is rejected with a message', (await page.textContent('[data-backup="status"]')).includes('isn\'t a progress backup'));
  check('an invalid file changes nothing', Object.keys((await stored('staging')).items).length === 2);

  // Valid file: preview first, then merge.
  await page.setInputFiles('#backup-file', backupFile({ [B_RETIRED]: { done: true, at: T } }, 'production'));
  await page.waitForSelector('[data-backup="preview"]');
  const preview = await page.textContent('[data-backup="preview"]');
  check('preview compares the backup with this device', preview.includes('1 of 22 delivered in the backup · 1 here'), preview);
  check('preview notes a backup from another environment', (await page.textContent('[data-backup="env-note"]')).includes('changes only this site\'s Staging progress'));
  check('preview has not changed anything yet', Object.keys((await stored('staging')).items).length === 2);
  check('preview has no horizontal overflow', await noHorizontalOverflow(page));
  const smallPreview = await smallTargets(page, '[data-backup="preview"] button');
  check('preview buttons are at least 44px', smallPreview.length === 0, smallPreview.join(', '));
  await page.$eval('[data-backup="preview"]', (el) => el.scrollIntoView({ block: 'center' }));
  await shot(page, 'backup-phone-402-preview');
  await page.click('[data-backup="merge"]');
  await page.waitForSelector('.toast-action');
  let s = await stored('staging');
  check('merge keeps both sets of progress', Boolean(s.items[A]) && Boolean(s.items[B]) && Boolean(s.items['retired-or-future']), JSON.stringify(s));
  check('a retired ID in the backup moves to its replacement', !s.items[B_RETIRED]);
  check('merge toast reports the result', (await page.textContent('.toast')).includes('Backup merged: 2 items done'));
  await page.click('.toast-action');
  s = await stored('staging');
  check('undo after merge restores the previous progress', Boolean(s.items[A]) && !s.items[B]);

  // Replace asks first; cancelling keeps everything.
  await page.setInputFiles('#backup-file', backupFile({ [B]: { done: true, at: T } }));
  await page.waitForSelector('[data-backup="preview"]');
  check('a same-environment backup has no environment note', (await page.$('[data-backup="env-note"]')) === null);
  await page.click('[data-backup="replace"]');
  await page.waitForSelector('dialog.dialog[open]');
  await shot(page, 'backup-phone-402-replace-confirm');
  await page.click('dialog.dialog button[value="cancel"]');
  check('cancelling replace changes nothing', Boolean((await stored('staging')).items[A]));
  await page.click('[data-backup="replace"]');
  await page.click('dialog.dialog button[value="ok"]');
  await page.waitForSelector('.toast:not(.toast-leaving) >> text=Backup restored');
  s = await stored('staging');
  check('replace makes this device match the backup', Object.keys(s.items).join() === B, JSON.stringify(s));
  await page.click('.tab[data-tab="home"]');
  check('Home reflects the import immediately', (await page.textContent('.collection-card .collection-meta')) === '21 cars to go');
  await page.click('.toast-action');
  check('undo after replace restores the previous progress', Boolean((await stored('staging')).items[A]) && !(await stored('staging')).items[B]);

  // Clear all, confirmed, with undo.
  await page.click('.tab[data-tab="settings"]');
  await page.waitForSelector('[data-testid="backup"]');
  await page.click('[data-backup="clear"]');
  await page.click('dialog.dialog button[value="ok"]');
  await page.waitForSelector('.toast:not(.toast-leaving) >> text=All progress cleared');
  check('clear all removes every mark', Object.keys((await stored('staging')).items).length === 0);
  check('export is disabled with nothing to export', await page.isDisabled('[data-backup="export"]'));
  await page.click('.toast-action');
  check('clear all can be undone', Object.keys((await stored('staging')).items).length === 2);

  check('production progress was never touched', (await page.evaluate(() => localStorage.getItem('gta6cc.production.progress'))) === prodRecord);
  check('no console or CSP errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // Small phone and desktop layouts.
  for (const width of [320, 1280]) {
    const p = await newPage({ width, height: width > 760 ? 900 : 700, base: '/staging/', hash: '#/settings', scale: width > 760 ? 1 : 2 });
    await p.evaluate(([t, a]) => localStorage.setItem('gta6cc.staging.progress', JSON.stringify({ schema: 1, items: { [a]: { done: true, at: t } }, updatedAt: t })), [T, A]);
    await p.reload();
    await p.waitForSelector('[data-testid="backup"]');
    await p.setInputFiles('#backup-file', backupFile({ [B]: { done: true, at: T } }, 'production'));
    await p.waitForSelector('[data-backup="preview"]');
    check(`${width}px: no horizontal overflow with the preview open`, await noHorizontalOverflow(p));
    await p.$eval('[data-testid="backup"]', (el) => el.scrollIntoView({ block: 'center' }));
    await shot(p, `backup-${width === 1280 ? 'desktop-1280' : 'phone-320'}-preview`);
    await p.context().close();
  }
}
