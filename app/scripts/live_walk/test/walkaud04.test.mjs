import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
// REQ-AUD-04: the walk used a bare 30 s checkbox check right after Expand; tables load after Expand, so it timed out without naming the cause. It must tick through tickTables.
const src = fs.readFileSync(new URL('../walkaud04.mjs', import.meta.url), 'utf8');
test('REQ-AUD-04 walk ticks the table through tickTables (waits for load, names the cause)', () => {
  assert.match(src, /tickTables\(page, \[a\.table\]/);
  assert.doesNotMatch(src, /getByRole\('checkbox'\)\.check\(/);
});
