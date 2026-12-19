// GI-1 (REQ-624, REQ-627): one brand module, the Nova favicon, and the use case link the exports and the App share.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { hashLink, REVIEW_TAB } from '../src/lib/runPages.js';
import * as B from '../src/lib/brand.js';

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), 'utf8');

test('brand.js names the product and builds the run and use case links', () => {
  assert.equal(B.BRAND_NAME, 'go/inspire');
  assert.match(B.NOVA_SVG, /^<svg[\s\S]*<\/svg>\s*$/);
  assert.doesNotMatch(B.NOVA_SVG, /@keyframes|animation/, 'the document variant is still');
  assert.equal(typeof B.novaPng, 'function');
  assert.equal(B.runUrl('https://x.app/', '42'), 'https://x.app/#/review/42');
  assert.equal(B.useCaseUrl('https://x.app/', '42', 'P01-U01'), 'https://x.app/#/review/42/P01-U01');
  for (const args of [['', '42', 'P01-U01'], ['https://x.app', '', 'P01-U01'], ['https://x.app', '42', '']]) assert.equal(B.useCaseUrl(...args), '');
});

test('the use case link reads back through hashLink as that use case on Review', () => {
  const link = hashLink(new URL(B.useCaseUrl('https://x.app', '42', 'P01-U01')).hash);
  assert.deepEqual({ page: link.page, sessionId: link.sessionId, useCaseId: link.useCaseId }, { page: REVIEW_TAB, sessionId: '42', useCaseId: 'P01-U01' });
});

test('the favicon is the Nova mark, index.html links it, and the logo component shows it', () => {
  assert.ok(existsSync(here('../public/favicon.svg')), 'public/favicon.svg exists');
  assert.match(read('../public/favicon.svg'), /go\/inspire/);
  const html = read('../index.html');
  assert.match(html, /<link rel="icon"[^>]*href="\/favicon\.svg"/);
  assert.match(html, /<title>go\/inspire<\/title>/);
  const logo = read('../src/components/DatabricksLogo.jsx');
  assert.match(logo, /favicon\.svg#bare/);
  assert.match(logo, /alt="go\/inspire"/);
});

test('xlsxDoc uses the shared use case link, not a local copy', () => {
  const x = read('../src/lib/docgen/xlsxDoc.js');
  assert.doesNotMatch(x, /const useCaseLink/);
  assert.match(x, /from '\.\.\/brand\.js'/);
});

// REQ-624: the Excel Summary carries the go/inspire name in its title cell and embeds the Nova mark as an image.
test('REQ-624: the Excel Summary shows go/inspire and the Nova mark image', async () => {
  const { createRequire } = await import('node:module');
  const { buildXlsx } = await import('../src/lib/docgen/xlsxDoc.js');
  const { buildDocModel } = await import('../src/lib/docgen/docModel.js');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
  const model = buildDocModel({ businessName: 'Acme', useCases: [{ id: 'AI1-UC1', name: 'Predict churn', domain: 'Sales', score: 8 }], values: {}, options: { languages: ['English'] } });
  const blob = await buildXlsx({ ...model, nova: { bytes: new Uint8Array(png) } }, ['name']);
  const JSZip = createRequire(import.meta.url)('jszip');
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const strings = await zip.file('xl/sharedStrings.xml').async('string');
  assert.ok(strings.includes('go/inspire'), 'the Summary names go/inspire');
  assert.ok(Object.keys(zip.files).some((f) => /^xl\/media\/image\d*\.png$/.test(f)), 'the Nova mark is embedded as a PNG');
});
