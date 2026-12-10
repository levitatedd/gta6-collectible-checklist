// Loads and indexes the catalog. Player progress is stored separately (see
// progress.js) and refers to items only by their permanent IDs.
import { validateCatalog } from './validate.js';

export async function loadCatalog(base = 'data/') {
  const get = async (path) => {
    const r = await fetch(base + path, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    return r.json();
  };
  const index = await get('catalog.json');
  const collections = {};
  await Promise.all(index.collections.map(async (e) => { collections[e.id] = await get(e.file); }));
  const errors = validateCatalog(index, collections);
  if (errors.length) throw new Error(`Catalog failed validation:\n${errors.slice(0, 10).join('\n')}`);
  return indexCatalog(index, collections);
}

export function indexCatalog(index, collections) {
  const list = index.collections.map((e) => collections[e.id]);
  const items = new Map();
  const spawns = new Map();
  for (const c of list) {
    const sources = new Map(c.sources.map((s) => [s.id, s]));
    const groups = new Map((c.groups || []).map((g) => [g.id, g]));
    c.sourceById = sources;
    c.groupById = groups;
    for (const it of c.items) {
      it.collection = c;
      items.set(it.id, it);
      for (const s of it.spawns) { s.item = it; spawns.set(s.id, s); }
    }
  }
  // Retired IDs that point at a replacement, for migrating saved progress.
  const replacements = new Map();
  for (const c of list) for (const r of c.retired || []) if (r.replacedBy) replacements.set(r.id, r.replacedBy);
  return { collections: list, byId: new Map(list.map((c) => [c.id, c])), items, spawns, replacements };
}

// Distinct guides reporting a spawn: shown as "Reported by N guides".
export function corroboration(spawn) {
  return spawn.sources.length;
}
