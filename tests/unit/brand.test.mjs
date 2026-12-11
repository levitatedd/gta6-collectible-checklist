import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const file = (p) => new URL(`../../${p}`, import.meta.url);
const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];
const sha256 = (p) => createHash('sha256').update(readFileSync(file(p))).digest('hex');

// Mike's supplied originals (#35) ship unchanged; these hashes catch accidental edits.
const ORIGINALS = {
  'src/img/brand/favicon.svg': 'c2bbb1e44686b5cd42ab7b4eb79ff3fd7e175e46025342c780a3b20f3668fd63',
  'src/img/brand/logo-wordmark.svg': 'e5062b0f2de3ec374162ca67a81548bdeef8e1d57c2b3256e7edc3e9f7f420bf',
  'src/img/brand/icon-512.png': '1c401f027bd16006194f6c016e9222e2a81c79b8b3f9b3dbe43ffb2fd2391cd8',
  'assets/brand/logo-full.png': 'decee854f33cc7be08b9cee5ab87b14f4ad8b9b363cc33009ef339d243587a09',
};

test('supplied brand originals are unchanged', () => {
  for (const [p, hash] of Object.entries(ORIGINALS)) assert.equal(sha256(p), hash, p);
});

test('PNG icons have their declared sizes', () => {
  for (const [p, size] of [['src/img/brand/icon-512.png', 512], ['src/img/brand/icon-192.png', 192], ['src/img/brand/apple-touch-icon.png', 180], ['src/img/brand/favicon-32.png', 32]]) {
    assert.deepEqual(pngSize(readFileSync(file(p))), [size, size], p);
  }
  assert.deepEqual(pngSize(readFileSync(file('assets/brand/logo-full.png'))), [1536, 1024]);
});

test('brand SVGs are plain vector art with no scripts or external references', () => {
  for (const p of ['src/img/brand/favicon.svg', 'src/img/brand/logo-wordmark.svg']) {
    const svg = readFileSync(file(p), 'utf8');
    assert.match(svg, /^<svg [^>]*viewBox="0 0 \d+ \d+"/, p);
    assert.doesNotMatch(svg, /<script|<foreignObject|<image|href=|on\w+=/i, p);
    assert.deepEqual(svg.match(/https?:\/\/[^"]+/g), ['http://www.w3.org/2000/svg'], p);
  }
});

test('web app manifest uses relative URLs and existing icons', () => {
  const m = JSON.parse(readFileSync(file('src/manifest.webmanifest'), 'utf8'));
  assert.equal(m.short_name, 'atlasVI');
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  for (const icon of m.icons) {
    assert.ok(!icon.src.startsWith('/'), icon.src);
    readFileSync(file(`src/${icon.src}`)); // throws if missing
    if (icon.type === 'image/png') assert.equal(icon.sizes, pngSize(readFileSync(file(`src/${icon.src}`))).join('x'));
  }
});

test('index.html presents atlasVI and links the brand icons relatively', () => {
  const html = readFileSync(file('src/index.html'), 'utf8');
  assert.match(html, /<title>atlasVI[^<]*unofficial[^<]*<\/title>/);
  for (const href of ['img/brand/favicon.svg', 'img/brand/favicon-32.png', 'img/brand/apple-touch-icon.png', 'manifest.webmanifest', 'css/brand.css']) {
    assert.ok(html.includes(`href="${href}"`), href);
  }
});
