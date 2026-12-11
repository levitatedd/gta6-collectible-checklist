// Catalog validation. Pure functions shared by the browser (to refuse a broken
// catalog) and the unit tests (to stop one being committed).
//
// See docs/catalog.md for the format. The main rules:
// - IDs are lowercase-kebab, unique across the whole catalog, and never reused.
// - Every item and spawn cites at least one source listed in its collection.
// - Unknown values are null, never guessed. Coordinates are optional and, when
//   present, must be inside the map's bounds and say where they came from.

import { ITEM_ICONS, LOCATION_TAGS, ACQUISITION_METHODS, MISSABLE, CHARACTERS, PRECISIONS as PRECISION_LIST } from './types.js';

export const SCHEMA = 1;
export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SPAWN_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Leonida map in metres (GTADB convention): the whole game world fits in ±16384 m.
export const COORD_SYSTEMS = { 'leonida-m': { min: -16384, max: 16384 } };
const PRECISIONS = new Set(PRECISION_LIST);
const SPAWN_KINDS = new Set(['primary', 'alternate', 'required']);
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
  // Optional presentation fields (docs/collections.md).
  if (c.icon !== undefined && !ITEM_ICONS.includes(c.icon)) err('.icon', `must be one of ${ITEM_ICONS}`);
  if (c.mapAction !== undefined && (!isStr(c.mapAction) || c.mapAction.length > 24)) err('.mapAction', 'must be short text (24 characters at most)');
  if (c.kicker !== undefined && !isStr(c.kicker)) err('.kicker', 'must be text');
  if (c.locationNoun !== undefined && (!isStr(c.locationNoun?.one) || !isStr(c.locationNoun?.many))) err('.locationNoun', 'needs one and many');
  const stages = new Set();
  if (c.stages !== undefined) {
    if (!Array.isArray(c.stages) || !c.stages.length) err('.stages', 'must be a non-empty list when present');
    for (const st of c.stages || []) {
      if (!ID_RE.test(st.id || '') || !isStr(st.label)) err('.stages', 'each stage needs an id and label');
      else if (stages.has(st.id)) err('.stages', `duplicate stage ${st.id}`);
      stages.add(st.id);
    }
  }

  const sources = new Map();
  for (const [i, s] of (c.sources || []).entries()) {
    if (!ID_RE.test(s.id || '')) err(`.sources[${i}]`, 'id must be lowercase-kebab');
    else if (sources.has(s.id)) err(`.sources[${i}]`, `duplicate source ${s.id}`);
    sources.set(s.id, s);
    if (!isStr(s.publisher) || !isStr(s.title)) err(`.sources.${s.id}`, 'needs publisher and title');
    if (!/^https:\/\/[^\s]+$/.test(s.url || '')) err(`.sources.${s.id}`, 'url must be https');
    if (s.retrieved !== null && !/^\d{4}-\d{2}-\d{2}$/.test(s.retrieved || '')) err(`.sources.${s.id}`, 'retrieved must be YYYY-MM-DD or null');
    if (s.credit !== undefined && typeof s.credit !== 'boolean') err(`.sources.${s.id}`, 'credit must be true or false');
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

  // Chapter, edition and unlock metadata, shared by collections and items (#29 reads it).
  const checkAvailability = (path, a) => {
    if (!a || typeof a !== 'object') { err(path, 'must be an object'); return; }
    for (const k of ['fromChapter', 'untilChapter']) if (a[k] !== null && !(Number.isInteger(a[k]) && a[k] > 0)) err(path, `${k} must be a positive integer or null`);
    if (Number.isInteger(a.fromChapter) && Number.isInteger(a.untilChapter) && a.untilChapter < a.fromChapter) err(path, 'untilChapter is before fromChapter');
    if (!MISSABLE.includes(a.missable)) err(path, `missable must be one of ${MISSABLE}`);
    for (const k of ['editions', 'requires']) if (a[k] !== undefined && (!Array.isArray(a[k]) || a[k].some((t) => !isStr(t)))) err(path, `${k} must be a list of text`);
    if (a.note !== undefined && !isStr(a.note)) err(path, 'note must be text');
    cite(`${path}.sources`, a.sources);
  };
  if (c.availability !== undefined) checkAvailability('.availability', c.availability);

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
    if (item.subtitle !== undefined && !isOptStr(item.subtitle)) err(p, 'subtitle must be text or null');
    if (item.stages !== undefined && (!Array.isArray(item.stages) || item.stages.some((id) => !stages.has(id)))) err(p, 'stages must list stage ids defined by the collection');
    if (item.acquisition !== undefined) {
      const a = item.acquisition;
      if (!ACQUISITION_METHODS.includes(a?.method)) err(`${p}.acquisition`, `method must be one of ${ACQUISITION_METHODS}`);
      if (!isStr(a?.text)) err(`${p}.acquisition`, 'text is required (our own words)');
      if (a?.requires !== undefined && (!Array.isArray(a.requires) || a.requires.some((t) => !isStr(t)))) err(`${p}.acquisition`, 'requires must be a list of text');
      cite(`${p}.acquisition.sources`, a?.sources);
    }
    if (item.character !== undefined && item.character !== null && !CHARACTERS[item.character]) err(p, `character must be one of ${Object.keys(CHARACTERS)} or null`);
    if (item.conflicts !== undefined && (!Array.isArray(item.conflicts) || item.conflicts.some((t) => !isStr(t)))) err(p, 'conflicts must be a list of text');
    if (item.related !== undefined && (!Array.isArray(item.related) || item.related.some((r) => !isStr(r)))) err(p, 'related must be a list of catalog references');
    if (item.availability !== undefined) checkAvailability(`${p}.availability`, item.availability);
    // locationRule "any" (default): finding any one location is enough, and one
    // of them is the primary. "all": every location is a required step
    // (kind "required"), ticked off separately while the item keeps one
    // completion state.
    const rule = item.locationRule ?? 'any';
    if (rule !== 'any' && rule !== 'all') err(p, 'locationRule must be any or all');
    if (rule === 'all') {
      if (!item.spawns.length) err(p, 'locationRule "all" needs at least one location');
      if (item.spawns.some((s) => s.kind !== 'required')) err(p, 'locations of a locationRule "all" item must have kind "required"');
    } else {
      const primaries = item.spawns.filter((s) => s.kind === 'primary').length;
      if (item.spawns.length && primaries !== 1) err(p, `needs exactly one primary spawn, has ${primaries}`);
    }
    for (const [j, s] of item.spawns.entries()) {
      const sp = `${p}.spawns[${j}]`;
      if (!SPAWN_ID_RE.test(s.id || '') || !s.id.startsWith(`${item.id}--`)) err(sp, `id must be "${item.id}--<place>"`);
      else if (seenIds.has(s.id)) err(sp, `duplicate id ${s.id}`);
      seenIds.add(s.id);
      if (!SPAWN_KINDS.has(s.kind)) err(sp, 'kind must be primary, alternate or required');
      if (!isStr(s.place) || !isStr(s.hint)) err(sp, 'place and hint are required');
      if (!isOptStr(s.area) || !isOptStr(s.region)) err(sp, 'area and region must be text or null');
      if (!Array.isArray(s.conditions) || s.conditions.some((n) => !isStr(n))) err(sp, 'conditions must be a list of text');
      if (typeof s.verifiedInGame !== 'boolean') err(sp, 'verifiedInGame must be true or false');
      if (s.availability !== undefined) checkAvailability(`${sp}.availability`, s.availability);
      if (s.sameAs !== undefined && !SPAWN_ID_RE.test(s.sameAs || '')) err(sp, 'sameAs must be a location id');
      if (s.tags !== undefined && (!Array.isArray(s.tags) || s.tags.some((t) => !LOCATION_TAGS.includes(t)))) err(sp, `tags must come from ${LOCATION_TAGS}`);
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

export function validateCatalog(index, collections, places = null) {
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
  // Cross-collection references: item.related entries are "<item id>",
  // "<collection id>" or "<collection id>/<group id>"; spawn.sameAs names a
  // location in another collection at the same physical spot.
  const all = Object.values(collections).filter(Boolean);
  const itemIds = new Set(all.flatMap((c) => (c.items || []).map((it) => it.id)));
  const spawnIds = new Set(all.flatMap((c) => (c.items || []).flatMap((it) => (it.spawns || []).map((s) => s.id))));
  const groupRefs = new Set(all.flatMap((c) => [c.id, ...(c.groups || []).map((g) => `${c.id}/${g.id}`)]));
  for (const c of all) for (const it of c.items || []) {
    for (const r of it.related || []) if (!itemIds.has(r) && !groupRefs.has(r)) errors.push(`${c.id}.${it.id}: related "${r}" is not an item, collection or collection/group`);
    for (const s of it.spawns || []) if (s.sameAs && (!spawnIds.has(s.sameAs) || s.sameAs.startsWith(`${it.id}--`))) errors.push(`${c.id}.${s.id}: sameAs "${s.sameAs}" must be a location of another item`);
  }
  // Goals that span collections (e.g. "30 of 34 reading items for 100%").
  for (const [i, g] of (index?.goals || []).entries()) {
    const p = `goals[${i}]${g?.id ? `(${g.id})` : ''}`;
    if (!ID_RE.test(g.id || '') || !isStr(g.title)) errors.push(`${p}: needs an id and title`);
    if (!Array.isArray(g.members) || !g.members.length || g.members.some((r) => !itemIds.has(r) && !groupRefs.has(r))) errors.push(`${p}: members must be items, collections or collection/group refs`);
    if (g.required !== null && !(Number.isInteger(g.required) && g.required > 0)) errors.push(`${p}: required must be a positive integer or null`);
    if (g.unit !== undefined && g.unit !== 'items' && g.unit !== 'groups') errors.push(`${p}: unit must be items or groups`);
    if (g.unit === 'groups' && (g.members || []).some((r) => !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(r) || !groupRefs.has(r))) errors.push(`${p}: a groups goal lists "<collection id>/<group id>" members only`);
    if (!['confirmed', 'reported', 'unknown'].includes(g.status)) errors.push(`${p}: status must be confirmed, reported or unknown`);
    if (!Array.isArray(g.sources) || !g.sources.length || g.sources.some((r) => !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(r) || !all.some((c) => r === `${c.id}/${r.split('/')[1]}` && (c.sources || []).some((s) => s.id === r.split('/')[1])))) errors.push(`${p}: sources must be "<collection id>/<source id>" refs`);
  }
  // Source IDs are shared across the catalog: the same ID must always mean the
  // same URL, so Settings can list each source once.
  const sourceUrls = new Map();
  for (const c of all) for (const s of c.sources || []) {
    const seen = sourceUrls.get(s.id);
    if (seen && seen.url !== s.url) errors.push(`${c.id}: source "${s.id}" has a different URL in ${seen.collection}; use another id`);
    else if (!seen) sourceUrls.set(s.id, { url: s.url, collection: c.id });
  }
  for (const s of places?.sources || []) {
    const seen = sourceUrls.get(s.id);
    if (seen && seen.url !== s.url) errors.push(`places: source "${s.id}" has a different URL in ${seen.collection}; use another id`);
  }
  if (index?.places !== undefined) errors.push(...validatePlaces(places, { seenIds, sourceIds: new Set(all.flatMap((c) => (c.sources || []).map((x) => x.id))), collectionIds: new Set(all.map((c) => c.id)) }));
  return errors;
}

// Places that are not collectibles (shops, services, points of interest),
// shown on the map only. src/data/places.json: { places: [...] }.
const PLACE_KINDS = new Set(['service', 'poi']);
export function validatePlaces(file, { seenIds = new Set(), sourceIds = new Set(), collectionIds = new Set() } = {}) {
  const errors = [];
  const err = (path, msg) => errors.push(`places${path}: ${msg}`);
  if (!file || !Array.isArray(file.places)) return ['places: file must contain a places list'];
  const own = new Map((file.sources || []).map((s) => [s.id, s]));
  for (const [i, pl] of file.places.entries()) {
    const p = `[${i}]${pl?.id ? `(${pl.id})` : ''}`;
    if (!ID_RE.test(pl.id || '')) err(p, 'id must be lowercase-kebab');
    else if (seenIds.has(pl.id)) err(p, `duplicate id ${pl.id}`);
    seenIds.add(pl.id);
    if (!PLACE_KINDS.has(pl.kind)) err(p, 'kind must be service or poi');
    if (!isStr(pl.name) || !isStr(pl.hint)) err(p, 'name and hint are required');
    if (!Array.isArray(pl.collections) || pl.collections.some((id) => !collectionIds.has(id))) err(p, 'collections must list known collection ids');
    if (!Array.isArray(pl.sources) || !pl.sources.length || pl.sources.some((id) => !own.has(id) && !sourceIds.has(id))) err(p, 'sources must name sources in places.json or a collection');
    if (pl.coords !== null) {
      const sys = COORD_SYSTEMS[pl.coords?.system];
      if (!sys) err(p, 'coords.system unknown');
      else for (const axis of ['x', 'y']) { const v = pl.coords[axis]; if (typeof v !== 'number' || v < sys.min || v > sys.max) err(p, `coords.${axis} out of range`); }
      if (!PRECISIONS.has(pl.coords?.precision)) err(p, 'coords.precision must be exact, landmark or area');
      if (!own.has(pl.coords?.source) && !sourceIds.has(pl.coords?.source)) err(p, 'coords.source must name a source');
    }
  }
  return errors;
}

// IDs a collection publishes: its own, items, spawns and stages ("<collection>::<stage>").
export function publishedIds(c) {
  return [c.id, ...(c.stages || []).map((st) => `${c.id}::${st.id}`), ...c.items.flatMap((it) => [it.id, ...it.spawns.map((s) => s.id)])];
}

// Every id that has ever been published must still exist or be retired.
export function checkIdRegistry(registry, collections, places = null) {
  const live = new Set();
  const retired = new Set();
  for (const c of Object.values(collections)) {
    live.add(c.id);
    for (const id of publishedIds(c)) live.add(id);
    for (const r of c.retired || []) retired.add(r.id);
  }
  for (const pl of places?.places || []) live.add(pl.id);
  for (const r of places?.retired || []) retired.add(r.id);
  const missing = registry.ids.filter((id) => !live.has(id) && !retired.has(id));
  const unregistered = [...live].filter((id) => !registry.ids.includes(id));
  return { missing, unregistered };
}
