// REQ-248: the live walk's Monitor check names no removed tab itself; it reads the one removed-tab list the tabNames scan also reads.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const APP = path.resolve(__dirname, '..', '..');

test('REQ-248: the walk step builds its removed-tab check from REMOVED_TAB_LABELS and spells no removed tab', async () => {
  const { REMOVED_TAB_LABELS } = await import(pathToFileURL(path.join(APP, 'frontend', 'src', 'lib', 'tabs.js')).href);
  const src = fs.readFileSync(path.join(APP, 'scripts', 'live_walk', 'walkbatch1.mjs'), 'utf8');
  const start = src.indexOf("step('REQ-248'");
  const body = src.slice(start, src.indexOf('\n}, {', start));
  assert.ok(start > 0 && body.includes('REMOVED_TAB_LABELS'), 'the step reads the shared list');
  for (const label of REMOVED_TAB_LABELS) assert.ok(!new RegExp(`\\b${label} (page|tab)\\b`).test(body), `the step spells "${label} tab"`);
});
