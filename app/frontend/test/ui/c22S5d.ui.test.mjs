// c22 s5d: Build and Generate docs findings docs#5/7/8, home#4/5/6/7/8 (ui_flow_audit s5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetUninstall } from '../../src/lib/implementControl.js';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const read = (f) => readFileSync(path.join(src, f), 'utf8');
const docs = read('components/GenerateDocsPages.jsx');
const page = read('pages/ImplementPage.jsx');

test('docs#5 step 8 reads "Your wording", not the internal "Vibe your docs"', () => {
  assert.match(docs, /vibe: 'Your wording'/);
  assert.doesNotMatch(docs, /vibe: 'Vibe your docs'/);
});

test('docs#7 the document cards sit in a 3-column grid', () => {
  assert.match(docs, /grid grid-cols-1 gap-3 sm:grid-cols-3/);
});

test('docs#8 the helper line says the infographic comes with "Each use case"', () => {
  assert.match(docs, /"Each use case" also makes an infographic\./);
  assert.doesNotMatch(docs, /Pick "Each use case" for the infographic/);
});

test('home#4 "Use case details" is a visible button, not a More menu item', () => {
  assert.doesNotMatch(page, /<MoreMenu/);
  assert.match(page, /data-use-case-details/);
});

test('home#5 a per-card uninstall names the asset; the header keeps the whole use case', () => {
  const latest = { spec_json: { outputs: { dashboard: true } } };
  assert.equal(assetUninstall('dashboard', latest, null, '').label, 'Uninstall the dashboard');
  assert.match(page, /Uninstall this use case/);
});

test('home#6 the filter banner is a neutral tint, red stays for errors', () => {
  const at = page.indexOf('aria-label="Filter from Start"');
  const block = page.slice(at, at + 1200);
  assert.doesNotMatch(block, /db-red/);
});

test('home#7 the group header shows no second count (the summary bar keeps it)', () => {
  assert.doesNotMatch(page, /aria-hidden>\{group\.items\.length\}/);
});

test('home#8 the schedule button reads "Pause" or "Resume" on one line', () => {
  const lib = read('lib/implementControl.js');
  assert.match(lib, /scheduled \? 'Pause' : 'Resume'/);
});
