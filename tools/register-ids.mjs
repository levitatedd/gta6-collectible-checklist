#!/usr/bin/env node
// Adds any new catalog IDs to tools/catalog-ids/<collection>.json. IDs are
// never removed: once published, an ID stays in use or is listed under a
// collection's "retired" entries (with replacedBy when progress should move).
//   node tools/register-ids.mjs
import { writeFileSync } from 'node:fs';
import { loadCatalogFiles, loadIdRegistry, REGISTRY_DIR } from './catalog-files.mjs';
import { publishedIds } from '../src/js/catalog/validate.js';

const { files, ids } = loadIdRegistry();
const known = new Set(ids);
const { collections, places } = loadCatalogFiles();
let added = 0;
for (const c of Object.values(collections)) {
  const file = files[c.id] || { collection: c.id, ids: [] };
  const fresh = publishedIds(c).filter((id) => !known.has(id));
  if (!fresh.length && files[c.id]) continue;
  file.ids.push(...fresh);
  added += fresh.length;
  writeFileSync(new URL(`${c.id}.json`, REGISTRY_DIR), `${JSON.stringify(file, null, 1)}\n`);
}
if (places) {
  const file = files.places || { collection: 'places', ids: [] };
  const fresh = places.places.map((p) => p.id).filter((id) => !known.has(id));
  if (fresh.length || !files.places) {
    file.ids.push(...fresh);
    added += fresh.length;
    writeFileSync(new URL('places.json', REGISTRY_DIR), `${JSON.stringify(file, null, 1)}\n`);
  }
}
console.log(added ? `Registered ${added} new IDs.` : 'No new IDs.');
