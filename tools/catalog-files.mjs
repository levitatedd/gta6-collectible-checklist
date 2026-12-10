// Reads the catalog from src/data for Node scripts and tests.
import { readFileSync, readdirSync } from 'node:fs';

export function loadCatalogFiles(root = new URL('../src/data/', import.meta.url)) {
  const index = JSON.parse(readFileSync(new URL('catalog.json', root), 'utf8'));
  const collections = {};
  for (const e of index.collections) collections[e.id] = JSON.parse(readFileSync(new URL(e.file, root), 'utf8'));
  const places = index.places ? JSON.parse(readFileSync(new URL(index.places, root), 'utf8')) : null;
  return { index, collections, places };
}

// The ID registry: one file per collection in tools/catalog-ids/, so
// collections added in parallel never edit the same file.
export const REGISTRY_DIR = new URL('./catalog-ids/', import.meta.url);

export function loadIdRegistry(dir = REGISTRY_DIR) {
  const files = {};
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    files[name.replace(/\.json$/, '')] = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
  }
  return { files, ids: Object.values(files).flatMap((f) => f.ids) };
}
