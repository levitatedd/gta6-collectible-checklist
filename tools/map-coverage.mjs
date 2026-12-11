// Map coordinate coverage per collection (#60).
//   node tools/map-coverage.mjs            Markdown table
//   node tools/map-coverage.mjs --json     machine-readable
// Counts catalog locations (spawns) with sourced coords, items with at least
// one positioned location, and positions by precision. Read-only.
import { loadCatalogFiles } from './catalog-files.mjs';

export function coverage({ index, collections }) {
  return index.collections.map(({ id }) => {
    const c = collections[id];
    const row = { id, title: c.title, items: c.items.length, itemsMapped: 0, spawns: 0, mapped: 0, exact: 0, landmark: 0, area: 0 };
    for (const item of c.items) {
      let any = false;
      for (const s of item.spawns) {
        row.spawns++;
        if (s.coords) { row.mapped++; row[s.coords.precision]++; any = true; }
      }
      if (any) row.itemsMapped++;
    }
    return row;
  });
}

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '–');

export function toMarkdown(rows) {
  const total = rows.reduce((t, r) => { for (const k of ['items', 'itemsMapped', 'spawns', 'mapped', 'exact', 'landmark', 'area']) t[k] += r[k]; return t; },
    { title: '**All collections**', items: 0, itemsMapped: 0, spawns: 0, mapped: 0, exact: 0, landmark: 0, area: 0 });
  const line = (r) => `| ${r.title} | ${r.mapped}/${r.spawns} (${pct(r.mapped, r.spawns)}) | ${r.itemsMapped}/${r.items} | ${r.exact} | ${r.landmark} | ${r.area} |`;
  return ['| Collection | Locations mapped | Items with a marker | Exact | Landmark | Area |', '|---|---:|---:|---:|---:|---:|', ...rows.map(line), line(total)].join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = coverage(loadCatalogFiles());
  console.log(process.argv.includes('--json') ? JSON.stringify(rows, null, 1) : toMarkdown(rows));
}
