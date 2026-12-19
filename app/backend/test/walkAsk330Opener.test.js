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
