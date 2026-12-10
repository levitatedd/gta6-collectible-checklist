import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deployTarget } from '../../scripts/lib/deploy-target.mjs';

const USER = 'levitate_gta6';
const ROOT = `/home/${USER}/gta6.mikethoene.com`;

test('main uploads to the web root and staging only to its child folder', () => {
  assert.equal(deployTarget('main', USER, ROOT), ROOT);
  assert.equal(deployTarget('main', USER, `${ROOT}/`), ROOT);
  assert.equal(deployTarget('staging', USER, ROOT), `${ROOT}/staging`);
});

test('unsafe or wrong destinations are refused', () => {
  for (const path of ['', '/', '/home', `/home/${USER}`, '~', 'gta6.mikethoene.com', `/home/other/gta6.mikethoene.com`,
    `${ROOT}/../other`, `${ROOT}/./x`, `${ROOT}/staging`, `${ROOT}; rm -rf /`, `/var/www/${USER}/x`]) {
    assert.throws(() => deployTarget('main', USER, path), undefined, `should refuse ${JSON.stringify(path)}`);
    assert.throws(() => deployTarget('staging', USER, path), undefined, `should refuse ${JSON.stringify(path)}`);
  }
});

test('only main and staging deploy, with a plain user name', () => {
  assert.throws(() => deployTarget('feature/x', USER, ROOT));
  assert.throws(() => deployTarget('main', '', ROOT));
  assert.throws(() => deployTarget('main', 'a b', ROOT));
});
