#!/usr/bin/env node
// Adds any new catalog IDs to tools/catalog-ids.json. IDs are never removed:
// once published, an ID stays in use or is listed under a collection's
// "retired" entries (with replacedBy when progress should move to another item).
//   node tools/register-ids.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { loadCatalogFiles } from './catalog-files.mjs';

const file = new URL('./catalog-ids.json', import.meta.url);
const registry = JSON.parse(readFileSync(file, 'utf8'));
const { collections } = loadCatalogFiles();
const added = [];
for (const c of Object.values(collections)) {
  for (const id of [c.id, ...c.items.flatMap((it) => [it.id, ...it.spawns.map((s) => s.id)])]) {
    if (!registry.ids.includes(id)) { registry.ids.push(id); added.push(id); }
  }
}
writeFileSync(file, `${JSON.stringify(registry, null, 1)}\n`);
console.log(added.length ? `Registered ${added.length} new IDs.` : 'No new IDs.');
