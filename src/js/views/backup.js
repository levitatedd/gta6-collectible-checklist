// Settings › Backup and restore (#7). Owned by the backup workstream.
//
// A backup is one JSON file holding the whole progress record for this
// environment (every collection, including IDs this catalog doesn't know), so
// collections added later are covered without changes here. Export reads and
// import writes only through progress.exportRecord() / replaceAll(), which use
// the environment-prefixed key: staging and production never touch each other.
//
// The pure helpers at the top are unit tested (tests/unit/backup.test.mjs);
// nothing here touches the DOM until renderBackup() runs.
import { h, set } from '../dom.js';
import { PROGRESS_SCHEMA, migrateProgress } from '../progress.js';
import { progressKeys } from '../catalog/types.js';
import { BUILD_INFO } from '../build-info.js';
import { confirmDialog } from '../ui/dialog.js';
import { toast } from '../ui/toast.js';

export const BACKUP_FORMAT = 'gta6cc-backup';
export const BACKUP_FORMAT_VERSION = 1;
export const MAX_BACKUP_BYTES = 1_000_000;
const MAX_ENTRIES = 50_000;
const MAX_KEY_LENGTH = 200;
const ENV_LABEL = { production: 'Production', staging: 'Staging', dev: 'Development' };

export function buildBackup(record, info = BUILD_INFO, now = new Date()) {
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    source: { env: info.env, version: info.version, build: info.build },
    progress: { schema: record.schema, items: record.items, updatedAt: record.updatedAt ?? null },
  };
}

export const backupFilename = (env, now = new Date()) => `gta6-checklist-progress-${env}-${now.toISOString().slice(0, 10)}.json`;

const validDate = (s) => typeof s === 'string' && s.length <= 40 && !Number.isNaN(Date.parse(s));
// Keys are catalog IDs or "<id>::<stage>": printable, short, no control characters.
// eslint-disable-next-line no-control-regex
const validKey = (k) => k.length > 0 && k.length <= MAX_KEY_LENGTH && !/[\u0000-\u001f\u007f]/.test(k);

const fail = (error) => ({ ok: false, error });

// Reads a backup file's text. Never throws; returns { ok, record, meta, dropped } or { ok: false, error }.
export function parseBackup(text, { replacements = new Map() } = {}) {
  if (typeof text !== 'string' || !text.trim()) return fail('This file is empty.');
  if (text.length > MAX_BACKUP_BYTES) return fail('This file is too large to be a progress backup.');
  let data;
  try { data = JSON.parse(text); } catch { return fail('This file isn\'t a progress backup (it isn\'t valid JSON).'); }
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.format !== BACKUP_FORMAT) {
    return fail('This file isn\'t a progress backup from this app.');
  }
  if (!Number.isInteger(data.formatVersion) || data.formatVersion < 1) return fail('This backup is damaged: its format version is missing.');
  if (data.formatVersion > BACKUP_FORMAT_VERSION) return fail('This backup was made by a newer version of the app. Reload the page to update, then try again.');
  const p = data.progress;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return fail('This backup is damaged: it has no progress in it.');
  if (typeof p.schema === 'number' && p.schema > PROGRESS_SCHEMA) return fail('This backup was made by a newer version of the app. Reload the page to update, then try again.');
  if (p.schema !== PROGRESS_SCHEMA || !p.items || typeof p.items !== 'object' || Array.isArray(p.items)) return fail('This backup is damaged: its progress can\'t be read.');
  const entries = Object.entries(p.items);
  if (entries.length > MAX_ENTRIES) return fail('This backup has more entries than the app can hold.');

  // Keep only well-formed completion records; count what was left out.
  let dropped = 0;
  const items = {};
  for (const [k, v] of entries) {
    if (!validKey(k) || !v || typeof v !== 'object' || v.done !== true) { dropped++; continue; }
    items[k] = { done: true, at: validDate(v.at) ? v.at : null };
  }
  // Same migration as local storage: retired IDs move to their replacements.
  const { record, notes } = migrateProgress({ schema: PROGRESS_SCHEMA, items, updatedAt: validDate(p.updatedAt) ? p.updatedAt : null }, replacements);
  if (record.readOnly || notes.includes('malformed')) return fail('This backup is damaged: its progress can\'t be read.');
  const src = data.source && typeof data.source === 'object' ? data.source : {};
  const str = (s) => (typeof s === 'string' && s.length <= 60 ? s : null);
  return {
    ok: true,
    record: { schema: PROGRESS_SCHEMA, items: record.items, updatedAt: record.updatedAt },
    meta: { exportedAt: validDate(data.exportedAt) ? data.exportedAt : null, env: str(src.env), version: str(src.version) },
    dropped,
  };
}

const earlier = (a, b) => {
  if (!a) return b ?? null;
  if (!b) return a;
  return Date.parse(a) <= Date.parse(b) ? a : b;
};

// Union of both records. An entry done in either stays done, with the earlier time.
export function mergeRecords(current, incoming) {
  const items = { ...current.items };
  for (const [k, v] of Object.entries(incoming.items)) {
    items[k] = items[k] ? { ...items[k], done: true, at: earlier(items[k].at, v.at) } : { ...v };
  }
  return { schema: PROGRESS_SCHEMA, items, updatedAt: current.updatedAt };
}

// Per-collection completion counts for a record, plus keys no collection owns.
export function summarize(catalog, record) {
  const isDone = (k) => record.items[k]?.done === true;
  const known = new Set();
  const collections = catalog.collections.map((c) => {
    for (const k of progressKeys(c)) known.add(k);
    return { id: c.id, title: c.shortTitle || c.title, label: c.completion.label.toLowerCase(), done: c.items.filter((it) => isDone(it.id)).length, total: c.items.length };
  });
  const keys = Object.keys(record.items).filter(isDone);
  return { collections, done: collections.reduce((n, c) => n + c.done, 0), keys: keys.length, unknown: keys.filter((k) => !known.has(k)).length };
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const formatDate = (iso) => {
  if (!iso) return 'Unknown date';
  try { return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; }
};

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: filename, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function renderBackup({ catalog, progress } = {}) {
  if (!catalog || !progress?.exportRecord || !progress?.replaceAll) return null;
  const replacements = catalog.replacements || new Map();

  const exportDesc = h('p', { class: 'setting-desc' });
  const exportBtn = h('button', { type: 'button', class: 'btn btn-ghost', dataset: { backup: 'export' }, onclick: onExport }, 'Export');
  const fileInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'backup-file', 'aria-label': 'Backup file', onchange: onFile });
  const chooseBtn = h('button', { type: 'button', class: 'btn btn-ghost', dataset: { backup: 'choose' }, onclick: () => fileInput.click() }, 'Import');
  // Error or import preview. Only in the page while it has something to say,
  // so the rows keep their separators.
  const status = h('div', { class: 'setting', dataset: { backup: 'status' } });
  const clearDesc = h('p', { class: 'setting-desc' });
  const clearBtn = h('button', { type: 'button', class: 'btn btn-ghost', dataset: { backup: 'clear' }, onclick: onClear }, 'Clear');

  let importRow;
  const box = h('div', { class: 'card', dataset: { testid: 'backup' } },
    h('div', { class: 'setting' },
      h('div', { class: 'setting-text' }, h('p', { class: 'setting-title', text: 'Export progress' }), exportDesc),
      exportBtn),
    importRow = h('div', { class: 'setting' },
      h('div', { class: 'setting-text' },
        h('p', { class: 'setting-title', text: 'Import a backup' }),
        h('p', { class: 'setting-desc', text: 'Restore from a backup file. You see what\'s in it before anything changes.' })),
      chooseBtn, fileInput),
    h('div', { class: 'setting' },
      h('div', { class: 'setting-text' }, h('p', { class: 'setting-title', text: 'Clear all progress' }), clearDesc),
      clearBtn),
    h('div', { class: 'setting' }, h('p', { class: 'setting-desc', text: `Backups hold this site's ${ENV_LABEL[BUILD_INFO.env] || BUILD_INFO.env} progress only, for every collection. They contain no personal details.` })));

  const refresh = () => {
    const s = summarize(catalog, progress.exportRecord());
    exportDesc.textContent = s.keys ? `Save a file with your progress on this device (${plural(s.done, 'item')} done).` : 'Nothing to export yet on this device.';
    exportBtn.disabled = !s.keys;
    clearDesc.textContent = s.keys ? `Removes every mark on this device, in every collection. You can undo straight afterwards.` : 'No progress on this device.';
    clearBtn.disabled = !s.keys || progress.readOnly;
    chooseBtn.disabled = progress.readOnly;
  };
  refresh();
  // Settings is rebuilt on each visit: stop listening once this copy has left the page.
  let shown = false;
  const unsubscribe = progress.subscribe(() => {
    if (box.isConnected) shown = true;
    else if (shown) { unsubscribe(); return; }
    refresh();
  });

  function showStatus(...nodes) {
    if (!nodes.length) { set(status); status.remove(); return; }
    set(status, ...nodes);
    if (!status.isConnected) importRow.after(status);
  }
  function showError(message) {
    showStatus(h('p', { class: 'warn', role: 'alert', text: message }));
  }

  function onExport() {
    const record = progress.exportRecord();
    const filename = backupFilename(BUILD_INFO.env);
    try {
      download(filename, `${JSON.stringify(buildBackup(record), null, 2)}\n`);
      toast(`Backup saved as ${filename}`);
    } catch {
      showError('This browser couldn\'t save the file. Try another browser.');
    }
  }

  async function onFile() {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) { showError('This file is too large to be a progress backup.'); return; }
    let text;
    try { text = await file.text(); } catch { showError('This file couldn\'t be read.'); return; }
    const parsed = parseBackup(text, { replacements });
    if (!parsed.ok) { showError(parsed.error); return; }
    showPreview(parsed);
  }

  function showPreview({ record, meta, dropped }) {
    const incoming = summarize(catalog, record);
    const here = summarize(catalog, progress.exportRecord());
    const heading = h('p', { class: 'setting-title', tabindex: '-1', text: 'Backup ready to import' });
    const cancel = () => { showStatus(); chooseBtn.focus(); };
    const apply = async (mode) => {
      if (mode === 'replace') {
        const ok = await confirmDialog({
          title: 'Replace progress?',
          body: `This replaces all progress on this device (${plural(here.done, 'item')} done) with the backup (${plural(incoming.done, 'item')} done). You can undo straight afterwards.`,
          confirmLabel: 'Replace', danger: true,
        });
        if (!ok) return;
      }
      const before = progress.exportRecord();
      const next = mode === 'merge' ? mergeRecords(before, record) : record;
      if (!progress.replaceAll(next)) {
        showError(progress.saveOk ? 'The backup couldn\'t be imported. Nothing was changed.' : 'The backup was loaded, but this browser is blocking storage, so it will be lost when you close the page.');
        return;
      }
      showStatus();
      const after = summarize(catalog, progress.exportRecord());
      toast(`Backup ${mode === 'merge' ? 'merged' : 'restored'}: ${plural(after.done, 'item')} done`, { actionLabel: 'Undo', onAction: () => progress.replaceAll(before), timeout: 15000 });
      chooseBtn.focus();
    };
    const sameEnv = !meta.env || meta.env === BUILD_INFO.env;
    // item-text: the shared flex-1 text block, so the preview spans the card.
    showStatus(h('div', { class: 'setting-text item-text', dataset: { backup: 'preview' } },
      h('div', { class: 'setting-text' },
        heading,
        h('dl', { class: 'kv' },
          h('dt', { text: 'Saved' }), h('dd', { text: formatDate(meta.exportedAt) }),
          h('dt', { text: 'From' }), h('dd', { text: [ENV_LABEL[meta.env] || meta.env || 'Unknown', meta.version && `version ${meta.version}`].filter(Boolean).join(', ') }),
          ...incoming.collections.flatMap((c, i) => [
            h('dt', { text: c.title }),
            h('dd', { dataset: { collection: c.id }, text: `${c.done} of ${c.total} ${c.label} in the backup · ${here.collections[i].done} here` }),
          ]),
          incoming.unknown > 0 && [h('dt', { text: 'Other' }), h('dd', { text: `${plural(incoming.unknown, 'entry', 'entries')} this version doesn't list yet. They are kept.` })]),
        !sameEnv && h('p', { class: 'setting-desc', dataset: { backup: 'env-note' }, text: `This backup came from ${ENV_LABEL[meta.env] || meta.env}. Importing it changes only this site's ${ENV_LABEL[BUILD_INFO.env] || BUILD_INFO.env} progress.` }),
        dropped > 0 && h('p', { class: 'setting-desc warn', text: `${plural(dropped, 'damaged entry', 'damaged entries')} will be skipped.` }),
        h('p', { class: 'setting-desc', text: 'Merge keeps everything done in either. Replace makes this device match the backup.' }),
        h('div', { class: 'dialog-actions' },
          h('button', { type: 'button', class: 'btn btn-ghost', dataset: { backup: 'cancel' }, onclick: cancel }, 'Cancel'),
          h('button', { type: 'button', class: 'btn btn-danger', dataset: { backup: 'replace' }, onclick: () => apply('replace') }, 'Replace'),
          h('button', { type: 'button', class: 'btn btn-primary', dataset: { backup: 'merge' }, onclick: () => apply('merge') }, 'Merge')))));
    heading.focus();
  }

  async function onClear() {
    const s = summarize(catalog, progress.exportRecord());
    const ok = await confirmDialog({ title: 'Clear all progress?', body: `This removes every mark on this device (${plural(s.done, 'item')} done, in every collection). You can undo straight afterwards.`, confirmLabel: 'Clear all', danger: true });
    if (!ok) return;
    const before = progress.exportRecord();
    if (!progress.replaceAll({ schema: PROGRESS_SCHEMA, items: {}, updatedAt: before.updatedAt })) { showError('Progress couldn\'t be cleared. Nothing was changed.'); return; }
    toast('All progress cleared', { actionLabel: 'Undo', onAction: () => progress.replaceAll(before), timeout: 15000 });
  }

  return box;
}
