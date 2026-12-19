// REQ-330: the Ask walk opens the Genie panel through the Genie mode button, never an inline "Ask Genie about ..." popover button.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', '..', 'scripts', 'live_walk', 'walkask330.mjs'), 'utf8');

test('walkask330 opens the panel from the Genie mode button', () => {
  assert.match(src, /button\[data-mode="genie"\]/);
});

test('walkask330 does not click a button by the loose /Ask Genie/ name', () => {
  assert.doesNotMatch(src, /getByRole\('button', \{ name: \/Ask Genie\/ \}\)/);
});

test('walkask330 reads the answer text outside the tables (table cells are tab-separated in innerText)', () => {
  assert.match(src, /cloneNode\(true\)[\s\S]*querySelectorAll\('table'\)\.forEach\(\(el\) => el\.remove\(\)\)/);
});

test('walkask330 records the served asset hash of the App and fails when it differs from the build (--hash)', async () => {
  const { checkServed } = await import('../../scripts/live_walk/servedAssets.mjs');
  assert.deepStrictEqual(checkServed(['index-AAA.js'], 'index-AAA.js'), []);
  assert.strictEqual(checkServed(['index-AAA.js'], 'index-BBB.js').length, 1);
  assert.strictEqual(checkServed([], 'index-AAA.js').length, 1);
  assert.deepStrictEqual(checkServed(['index-AAA.js'], undefined), []);
});
