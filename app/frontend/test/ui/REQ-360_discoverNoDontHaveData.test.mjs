// REQ-360: the Discover launch page has no "I don't have data" choice (REQ-577 moved the sample-table way in to the Start wizard).
// ALREADY-ON-DEV; the browser proof is installerCatalogs.ui.test.mjs. This pure-node proof reads the sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (p) => readFileSync(fileURLToPath(new URL(`../../src/${p}`, import.meta.url)), 'utf8');
const NO_DATA = /I don.t have data|I do not have data/i;

test("REQ-360: the Discover launch page and the Start wizard have no \"I don't have data\" label", () => {
  for (const f of ['pages/LaunchPage.jsx', 'components/startWizard/StartWizard.jsx', 'pages/ChoosePage.jsx']) {
    let s = '';
    try { s = read(f); } catch { continue; }
    assert.ok(!NO_DATA.test(s), `${f} offers an I-don't-have-data choice`);
  }
});

test('REQ-360 must-keep: the sample-table way in stays in the wizard as "Try it on sample tables"', () => {
  assert.match(read('components/startWizard/StartWizard.jsx'), /Try it on sample tables/);
});

test('REQ-360 must-fail case: the matcher catches the old label', () => {
  assert.ok(NO_DATA.test("I don't have data"));
});
