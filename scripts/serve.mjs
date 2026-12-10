#!/usr/bin/env node
// Small static server for local testing and the browser checks.
//   node scripts/serve.mjs                                 # dist/ at /
//   node scripts/serve.mjs --mount /=dist/production --mount /staging/=dist/staging --port 8790
// Sends the same Content-Security-Policy as src/.htaccess, so CSP problems show up locally.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { CSP } from './lib/csp.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg',
};

export function startServer({ mounts, port = 0, host = '127.0.0.1' }) {
  // Longest prefix first, so /staging/ wins over /.
  const list = Object.entries(mounts).map(([prefix, dir]) => [prefix, resolve(dir)]).sort((a, b) => b[0].length - a[0].length);
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const path = decodeURIComponent(url.pathname);
    const mount = list.find(([prefix]) => path.startsWith(prefix) || `${path}/` === prefix);
    if (!mount) { res.writeHead(404).end('Not found'); return; }
    if (`${path}/` === mount[0]) { res.writeHead(301, { Location: mount[0] }).end(); return; }
    let rel = path.slice(mount[0].length);
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const file = normalize(join(mount[1], rel));
    if (!file.startsWith(mount[1] + sep) && file !== mount[1]) { res.writeHead(403).end(); return; }
    try {
      const s = await stat(file);
      if (!s.isFile()) throw new Error('not a file');
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
        'Content-Security-Policy': CSP,
        'Cache-Control': 'no-cache',
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    }
  });
  return new Promise((ok) => server.listen(port, host, () => ok(server)));
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { values } = parseArgs({ options: { mount: { type: 'string', multiple: true }, port: { type: 'string', default: '8790' } } });
  const mounts = {};
  for (const m of values.mount || ['/=dist']) {
    const [prefix, dir] = m.split('=');
    mounts[prefix.endsWith('/') ? prefix : `${prefix}/`] = dir;
  }
  const server = await startServer({ mounts, port: Number(values.port) });
  console.log(`Serving on http://127.0.0.1:${server.address().port}/ ${JSON.stringify(mounts)}`);
}
