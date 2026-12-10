// Player progress: one completion state per catalog item, stored locally.
// Every collection shares this one record under the environment-prefixed key
// (gta6cc.<env>.progress). Keys are catalog IDs: item IDs for completion,
// spawn IDs for per-location ticks, and "<item id>::<stage id>" for stages
// (see docs/collections.md). Only item keys count towards completion.
//
// Stored under <env prefix>.progress as
//   { schema: 1, items: { "<item id>": { done: true, at: "<ISO time>" } }, updatedAt }
// Records for IDs the catalog doesn't know (an older or newer catalog) are
// kept untouched, never deleted, so a catalog change can't erase progress.
// Retired IDs with a replacement are moved to the new ID on load.
import { readJSON, writeJSON } from './storage.js';

export const PROGRESS_SCHEMA = 1;
const NAME = 'progress';

// Turns whatever is stored into a schema-1 record. Pure, so it is unit tested.
export function migrateProgress(raw, replacements = new Map()) {
  const notes = [];
  let record;
  if (raw == null) {
    record = { schema: PROGRESS_SCHEMA, items: {}, updatedAt: null };
  } else if (raw.__malformed !== undefined || typeof raw !== 'object') {
    notes.push('malformed');
    record = { schema: PROGRESS_SCHEMA, items: {}, updatedAt: null };
  } else if (Array.isArray(raw)) {
    // Pre-schema shape: a plain list of completed IDs.
    notes.push('migrated-from-list');
    const at = new Date(0).toISOString();
    record = { schema: PROGRESS_SCHEMA, items: Object.fromEntries(raw.filter((id) => typeof id === 'string').map((id) => [id, { done: true, at }])), updatedAt: null };
  } else if (raw.schema === PROGRESS_SCHEMA && raw.items && typeof raw.items === 'object') {
    record = { schema: PROGRESS_SCHEMA, items: { ...raw.items }, updatedAt: raw.updatedAt ?? null };
  } else if (typeof raw.schema === 'number' && raw.schema > PROGRESS_SCHEMA) {
    // Written by a newer version of the app: use what we understand, never overwrite blindly.
    notes.push('newer-schema');
    record = { schema: raw.schema, items: { ...(raw.items || {}) }, updatedAt: raw.updatedAt ?? null, readOnly: true };
  } else {
    notes.push('malformed');
    record = { schema: PROGRESS_SCHEMA, items: {}, updatedAt: null };
  }
  // Drop entries that aren't records, keep everything else.
  for (const [id, v] of Object.entries(record.items)) {
    if (!v || typeof v !== 'object' || typeof v.done !== 'boolean') { delete record.items[id]; notes.push('dropped-bad-entry'); }
  }
  for (const [oldId, newId] of replacements) {
    if (record.items[oldId] && !record.items[newId]) {
      record.items[newId] = record.items[oldId];
      delete record.items[oldId];
      notes.push(`moved ${oldId}`);
    }
  }
  return { record, notes };
}

export function createProgress({ replacements = new Map(), storage = { readJSON, writeJSON } } = {}) {
  const listeners = new Set();
  const migrated = migrateProgress(storage.readJSON(NAME), replacements);
  const { notes } = migrated;
  let { record } = migrated;
  if (notes.includes('malformed')) {
    // Keep the unreadable value for diagnosis instead of losing it silently.
    const raw = storage.readJSON(NAME);
    storage.writeJSON(`${NAME}.unreadable-${Date.now()}`, raw);
  }
  let saveOk = true;
  const save = () => {
    if (record.readOnly) return false;
    record.updatedAt = new Date().toISOString();
    saveOk = storage.writeJSON(NAME, { schema: record.schema, items: record.items, updatedAt: record.updatedAt });
    return saveOk;
  };
  if (notes.some((n) => n.startsWith('moved') || n === 'migrated-from-list' || n === 'dropped-bad-entry')) save();
  const emit = (ids) => listeners.forEach((fn) => fn(ids));

  const api = {
    notes,
    get readOnly() { return Boolean(record.readOnly); },
    get saveOk() { return saveOk; },
    isDone: (id) => record.items[id]?.done === true,
    doneAt: (id) => (record.items[id]?.done ? record.items[id].at : null),
    set(id, done) {
      if (record.readOnly) return false;
      if (done) record.items[id] = { done: true, at: new Date().toISOString() };
      else delete record.items[id];
      save();
      emit([id]);
      return true;
    },
    toggle(id) { return api.set(id, !api.isDone(id)); },
    count(items) { return items.reduce((n, it) => n + (api.isDone(it.id) ? 1 : 0), 0); },
    reset(ids) {
      if (record.readOnly) return [];
      const removed = ids.filter((id) => record.items[id]);
      for (const id of removed) delete record.items[id];
      save();
      emit(removed);
      return removed;
    },
    restore(entries) {
      Object.assign(record.items, entries);
      save();
      emit(Object.keys(entries));
    },
    // Backup and restore (#7): the full stored record, and an atomic replace
    // that saves once and emits a single change event (listeners get null).
    exportRecord() { return JSON.parse(JSON.stringify({ schema: record.schema, items: record.items, updatedAt: record.updatedAt })); },
    replaceAll(next) {
      if (record.readOnly) return false;
      // Callers validate first; this still refuses anything it can't read
      // rather than wiping progress.
      const { record: clean, notes: n } = migrateProgress(next, replacements);
      if (clean.readOnly || n.includes('malformed') || next == null) return false;
      record = clean;
      const ok = save();
      emit(null);
      return ok;
    },
    snapshot(ids) { return Object.fromEntries(ids.filter((id) => record.items[id]).map((id) => [id, record.items[id]])); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // Another tab changed progress: reload it.
    reload() {
      ({ record } = migrateProgress(storage.readJSON(NAME), replacements));
      emit(null);
    },
  };
  return api;
}
