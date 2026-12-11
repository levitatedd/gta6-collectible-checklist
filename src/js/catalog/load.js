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
  let places = null;
  await Promise.all([
    ...index.collections.map(async (e) => { collections[e.id] = await get(e.file); }),
    index.places && get(index.places).then((p) => { places = p; }),
  ]);
  const errors = validateCatalog(index, collections, places);
  if (errors.length) throw new Error(`Catalog failed validation:\n${errors.slice(0, 10).join('\n')}`);
  return indexCatalog(index, collections, places);
}

export function indexCatalog(index, collections, placesFile = null) {
  const list = index.collections.map((e) => {
    if (!collections[e.id]) throw new Error(`indexCatalog: collection "${e.id}" is listed in catalog.json but was not loaded`);
    return collections[e.id];
  });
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
  // Non-collectible map places (shops, services). Their sources may be listed
  // in places.json or in a related collection.
  const placeSources = new Map([...list.flatMap((c) => c.sources.map((s) => [s.id, s])), ...(placesFile?.sources || []).map((s) => [s.id, s])]);
  const places = (placesFile?.places || []).map((p) => ({ ...p, sourceList: p.sources.map((id) => placeSources.get(id)).filter(Boolean) }));
  // Cross-collection goals resolve to the items they cover (deduplicated).
  const byIdC = new Map(list.map((c) => [c.id, c]));
  const resolve = (ref) => {
    if (items.has(ref)) return [items.get(ref)];
    const [cid, gid] = ref.split('/');
    const c = byIdC.get(cid);
    return c ? c.items.filter((it) => !gid || it.group === gid) : [];
  };
  // unit "groups": each member is a set, done when all its items are done.
  const goals = (index.goals || []).map((g) => ({
    ...g, unit: g.unit || 'items', items: [...new Set(g.members.flatMap(resolve))],
    groups: g.unit === 'groups' ? g.members.map((ref) => ({ ref, label: byIdC.get(ref.split('/')[0])?.groupById.get(ref.split('/')[1])?.label || ref, items: resolve(ref) })) : null,
  }));
  return { goals, collections: list, byId: new Map(list.map((c) => [c.id, c])), items, spawns, replacements, places, placeSources: placesFile?.sources || [] };
}

// Distinct guides reporting a spawn: shown as "Reported by N guides".
export function corroboration(spawn) {
  return spawn.sources.length;
}
