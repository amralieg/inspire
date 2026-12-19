// REQ-769 (wk67): the run list draws "Open run <name>" buttons (ChoosePage), not /review/ anchors, so the
// bulk-value walk must find its session by clicking those buttons, never by scraping anchors.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const walk = fs.readFileSync(path.join(root, 'scripts/live_walk/walkwk67.mjs'), 'utf8');
const choose = fs.readFileSync(path.join(root, 'frontend/src/pages/ChoosePage.jsx'), 'utf8');

test('wk67 walk finds a session through the Open run buttons', () => {
  assert.match(choose, /aria-label=\{`Open run \$\{name\}`\}/);
  assert.doesNotMatch(walk, /a\[href\*="\/review\/"\]/);
  assert.match(walk, /name: \/\^Open run \//);
});

test('wk67 walk judges "at the top" against the use case list, not a fixed pixel row', () => {
  assert.doesNotMatch(walk, /first\.top < 400/);
  assert.match(walk, /progress is not above the use case list/);
  assert.match(walk, /findSessions\(page\)\)\[0\]/);
});
