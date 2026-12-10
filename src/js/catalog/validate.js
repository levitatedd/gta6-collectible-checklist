// Catalog validation. Pure functions shared by the browser (to refuse a broken
// catalog) and the unit tests (to stop one being committed).
//
// See docs/catalog.md for the format. The main rules:
// - IDs are lowercase-kebab, unique across the whole catalog, and never reused.
// - Every item and spawn cites at least one source listed in its collection.
// - Unknown values are null, never guessed. Coordinates are optional and, when
//   present, must be inside the map's bounds and say where they came from.

export const SCHEMA = 1;
export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SPAWN_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Leonida map in metres (GTADB convention): the whole game world fits in ±16384 m.
export const COORD_SYSTEMS = { 'leonida-m': { min: -16384, max: 16384 } };
const PRECISIONS = new Set(['exact', 'landmark', 'area']);
const SPAWN_KINDS = new Set(['primary', 'alternate']);
const TOTAL_STATUS = new Set(['confirmed', 'reported', 'unknown']);

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isOptStr = (v) => v === null || isStr(v);

export function validateCollection(c, { seenIds = new Set() } = {}) {
  const errors = [];
  const err = (path, msg) => errors.push(`${c?.id || '?'}${path}: ${msg}`);
  if (!c || typeof c !== 'object') return ['collection is not an object'];
  if (c.schema !== SCHEMA) err('', `schema must be ${SCHEMA}`);
  if (!ID_RE.test(c.id || '')) err('', 'id must be lowercase-kebab');
  if (!Number.isInteger(c.revision) || c.revision < 1) err('', 'revision must be a positive integer');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.updated || '')) err('', 'updated must be YYYY-MM-DD');
  for (const k of ['title', 'shortTitle', 'category', 'description']) if (!isStr(c[k])) err(`.${k}`, 'required');
  if (!isStr(c.itemNoun?.one) || !isStr(c.itemNoun?.many)) err('.itemNoun', 'needs one and many');
  if (!isStr(c.completion?.label) || !isStr(c.completion?.action) || !isStr(c.completion?.undoAction)) err('.completion', 'needs label, action and undoAction');
  if (!TOTAL_STATUS.has(c.total?.status)) err('.total.status', `must be one of ${[...TOTAL_STATUS]}`);
  if (c.total?.count !== null && !Number.isInteger(c.total?.count)) err('.total.count', 'must be an integer or null');
  if (c.total?.status === 'unknown' && c.total?.count !== null) err('.total.count', 'must be null when the total is unknown');

  const sources = new Map();
  for (const [i, s] of (c.sources || []).entries()) {
    if (!ID_RE.test(s.id || '')) err(`.sources[${i}]`, 'id must be lowercase-kebab');
    else if (sources.has(s.id)) err(`.sources[${i}]`, `duplicate source ${s.id}`);
    sources.set(s.id, s);
    if (!isStr(s.publisher) || !isStr(s.title)) err(`.sources.${s.id}`, 'needs publisher and title');
    if (!/^https:\/\/[^\s]+$/.test(s.url || '')) err(`.sources.${s.id}`, 'url must be https');
    if (s.retrieved !== null && !/^\d{4}-\d{2}-\d{2}$/.test(s.retrieved || '')) err(`.sources.${s.id}`, 'retrieved must be YYYY-MM-DD or null');
  }
  if (!sources.size) err('.sources', 'at least one source is required');
  const groups = new Set();
  for (const g of c.groups || []) {
    if (!ID_RE.test(g.id || '') || !isStr(g.label)) err('.groups', 'each group needs an id and label');
    groups.add(g.id);
  }
  const cite = (path, list, { min = 1 } = {}) => {
    if (!Array.isArray(list) || list.length < min) { err(path, `needs at least ${min} source`); return; }
    if (new Set(list).size !== list.length) err(path, 'lists a source twice');
    for (const id of list) if (!sources.has(id)) err(path, `unknown source "${id}"`);
  };

  if (!Array.isArray(c.items) || !c.items.length) err('.items', 'at least one item is required');
  for (const [i, item] of (c.items || []).entries()) {
    const p = `.items[${i}]${item?.id ? `(${item.id})` : ''}`;
    if (!ID_RE.test(item.id || '')) err(p, 'id must be lowercase-kebab');
    else if (seenIds.has(item.id)) err(p, `duplicate id ${item.id}`);
    seenIds.add(item.id);
    if (!isStr(item.name)) err(p, 'name is required');
    if (!isOptStr(item.manufacturer ?? null)) err(p, 'manufacturer must be text or null');
    if (groups.size && !groups.has(item.group)) err(p, `unknown group "${item.group}"`);
    if (typeof item.spoiler !== 'boolean') err(p, 'spoiler must be true or false');
    if (!Array.isArray(item.notes) || item.notes.some((n) => !isStr(n))) err(p, 'notes must be a list of text');
    cite(`${p}.sources`, item.sources);
    if (!Array.isArray(item.spawns)) { err(p, 'spawns must be a list'); continue; }
    const primaries = item.spawns.filter((s) => s.kind === 'primary').length;
    if (item.spawns.length && primaries !== 1) err(p, `needs exactly one primary spawn, has ${primaries}`);
    for (const [j, s] of item.spawns.entries()) {
      const sp = `${p}.spawns[${j}]`;
      if (!SPAWN_ID_RE.test(s.id || '') || !s.id.startsWith(`${item.id}--`)) err(sp, `id must be "${item.id}--<place>"`);
      else if (seenIds.has(s.id)) err(sp, `duplicate id ${s.id}`);
      seenIds.add(s.id);
      if (!SPAWN_KINDS.has(s.kind)) err(sp, 'kind must be primary or alternate');
      if (!isStr(s.place) || !isStr(s.hint)) err(sp, 'place and hint are required');
      if (!isOptStr(s.area) || !isOptStr(s.region)) err(sp, 'area and region must be text or null');
      if (!Array.isArray(s.conditions) || s.conditions.some((n) => !isStr(n))) err(sp, 'conditions must be a list of text');
      if (typeof s.verifiedInGame !== 'boolean') err(sp, 'verifiedInGame must be true or false');
      cite(`${sp}.sources`, s.sources);
      if (s.coords !== null) {
        const sys = COORD_SYSTEMS[s.coords?.system];
        if (!sys) err(sp, `coords.system must be one of ${Object.keys(COORD_SYSTEMS)}`);
        else for (const axis of ['x', 'y']) {
          const v = s.coords[axis];
          if (typeof v !== 'number' || !Number.isFinite(v) || v < sys.min || v > sys.max) err(sp, `coords.${axis} out of range`);
        }
        if (!PRECISIONS.has(s.coords?.precision)) err(sp, 'coords.precision must be exact, landmark or area');
        if (!sources.has(s.coords?.source)) err(sp, 'coords.source must name a listed source');
        if (s.coords?.precision === 'landmark' && !isStr(s.coords?.landmark)) err(sp, 'landmark coords must name the landmark');
      }
    }
  }
  for (const r of c.retired || []) {
    if (!ID_RE.test(r.id || '') && !SPAWN_ID_RE.test(r.id || '')) err('.retired', `bad id ${r.id}`);
    if (seenIds.has(r.id)) err('.retired', `${r.id} is retired but still in use`);
    if (r.replacedBy != null && !(c.items || []).some((it) => it.id === r.replacedBy)) err('.retired', `${r.id} is replaced by unknown item ${r.replacedBy}`);
  }
  return errors;
}

export function validateCatalog(index, collections) {
  const errors = [];
  if (index?.schema !== SCHEMA) errors.push(`catalog schema must be ${SCHEMA}`);
  const seenIds = new Set();
  const ids = new Set();
  for (const entry of index?.collections || []) {
    if (ids.has(entry.id)) errors.push(`collection ${entry.id} listed twice`);
    ids.add(entry.id);
    const c = collections[entry.id];
    if (!c) { errors.push(`collection ${entry.id} is missing`); continue; }
    if (c.id !== entry.id) errors.push(`collection file ${entry.file} has id ${c.id}, expected ${entry.id}`);
    if (seenIds.has(c.id)) errors.push(`id ${c.id} is used twice`);
    seenIds.add(c.id);
    errors.push(...validateCollection(c, { seenIds }));
  }
  return errors;
}

// Every id that has ever been published must still exist or be retired.
export function checkIdRegistry(registry, collections) {
  const live = new Set();
  const retired = new Set();
  for (const c of Object.values(collections)) {
    live.add(c.id);
    for (const it of c.items) { live.add(it.id); for (const s of it.spawns) live.add(s.id); }
    for (const r of c.retired || []) retired.add(r.id);
  }
  const missing = registry.ids.filter((id) => !live.has(id) && !retired.has(id));
  const unregistered = [...live].filter((id) => !registry.ids.includes(id));
  return { missing, unregistered };
}
