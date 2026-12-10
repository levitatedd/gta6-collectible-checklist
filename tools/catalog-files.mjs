// Reads the catalog from src/data for Node scripts and tests.
import { readFileSync } from 'node:fs';

export function loadCatalogFiles(root = new URL('../src/data/', import.meta.url)) {
  const index = JSON.parse(readFileSync(new URL('catalog.json', root), 'utf8'));
  const collections = {};
  for (const e of index.collections) collections[e.id] = JSON.parse(readFileSync(new URL(e.file, root), 'utf8'));
  return { index, collections };
}
