// REQ-662: the walker's Runs-page loop must survive a row that errors while read (innerText timeout) and try the next finished run.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
test('walk658_662 openReview catches a per-row failure and continues', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../scripts/live_walk/walk658_662.mjs'), 'utf8');
  const loop = src.slice(src.indexOf('for (let i = 0; i < n && !opened'), src.indexOf('if (!opened) throw'));
  assert.match(loop, /\.catch\(\(\) => false\)/);
  assert.doesNotMatch(loop, /^\s{6}const txt = \(await rows\.nth\(i\)\.innerText\(\)\)/m);
});
