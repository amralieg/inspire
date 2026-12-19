const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// REQ-427 (REQ-511 moved the asset line into the reader; the compact rows have none): the live walk must open the reader first.
test('REQ-427: the live walk reads the asset line in the opened reader, not in the compact rows', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'scripts', 'live_walk', 'walk427.mjs'), 'utf8');
  assert.match(src, /\[data-use-case-row\]'\)\.first\(\)\.locator\('\[data-row-name\]'\)\.click\(\)/, 'the walk opens the first row reader');
  assert.match(src, /\[data-review-reader\] \[data-use-case-assets\]/, 'the walk reads the asset line inside the reader');
});
