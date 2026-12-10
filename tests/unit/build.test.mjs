import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildInfo, buildSite, findAbsolutePaths } from '../../scripts/lib/build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tmp = () => mkdtempSync(join(tmpdir(), 'gta6-build-'));

test('staging and production get different base paths and storage prefixes', () => {
  const p = buildInfo({ env: 'production', version: '0.1.0', build: 'abcdef123456' });
  const s = buildInfo({ env: 'staging', version: '0.1.0-staging', build: 'abcdef123456' });
  assert.equal(p.basePath, '/');
  assert.equal(s.basePath, '/staging/');
  assert.notEqual(p.storagePrefix, s.storagePrefix);
});

test('version labels must match the environment', () => {
  assert.throws(() => buildInfo({ env: 'production', version: '0.1.0-staging', build: 'dev' }));
  assert.throws(() => buildInfo({ env: 'staging', version: '0.1.0', build: 'dev' }));
  assert.throws(() => buildInfo({ env: 'qa' }));
  assert.throws(() => buildInfo({ env: 'dev', version: 'v1' }));
  assert.throws(() => buildInfo({ env: 'dev', build: 'not a sha' }));
});

test('the real site builds for both environments with stamped version files', () => {
  for (const [env, version] of [['production', '0.1.0'], ['staging', '0.1.1-staging']]) {
    const out = join(tmp(), env);
    buildSite({ src: join(root, 'src'), out, env, version, build: '0123456789ab' });
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'version.json'), 'utf8')), { version, build: '0123456789ab', env });
    const info = readFileSync(join(out, 'js', 'build-info.js'), 'utf8');
    assert.match(info, new RegExp(`"env":"${env}"`));
    assert.ok(JSON.parse(readFileSync(join(out, 'changelog.json'), 'utf8')));
  }
});

test('root-relative asset URLs are rejected because they break /staging/', () => {
  const src = tmp();
  mkdirSync(join(src, 'js'));
  writeFileSync(join(src, 'index.html'), '<link rel="stylesheet" href="/css/app.css">');
  writeFileSync(join(src, 'js', 'a.js'), "fetch('/data/x.json'); fetch('data/ok.json'); const u = 'https://example.com/';");
  const problems = findAbsolutePaths(src);
  assert.equal(problems.length, 2);
  assert.throws(() => buildSite({ src, out: join(tmp(), 'o'), env: 'dev' }), /Root-relative/);
});

test('protocol-relative and relative URLs are allowed', () => {
  const src = tmp();
  writeFileSync(join(src, 'index.html'), '<a href="./">x</a><a href="#/home">y</a><link href="css/a.css">');
  assert.deepEqual(findAbsolutePaths(src), []);
});
