import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CSP } from '../../scripts/lib/csp.mjs';

test('the local server sends the same Content-Security-Policy as DreamHost', () => {
  const htaccess = readFileSync(new URL('../../src/.htaccess', import.meta.url), 'utf8');
  const m = /Content-Security-Policy "([^"]+)"/.exec(htaccess);
  assert.ok(m, 'src/.htaccess sets a Content-Security-Policy');
  assert.equal(m[1], CSP);
});
