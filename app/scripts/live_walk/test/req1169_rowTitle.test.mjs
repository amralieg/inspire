import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../', import.meta.url);
const walks = readdirSync(dir).filter((f) => /\.mjs$/.test(f));
test('REQ-1169 must fail on a planted literal: a hardcoded table count in a row title is caught', () => {
  assert.match("'W03_data', 'Wizard: Data step, Let me choose, pick 4 tables'", /pick \d+ tables'/);
});
test('REQ-1169 must keep: no walk row title hardcodes the number of tables, it comes from --tables', () => {
  const bad = walks.filter((f) => /pick \d+ tables'/.test(readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(bad, []);
  assert.match(readFileSync(new URL('journey.mjs', dir), 'utf8'), /pick \$\{TABLES\.length\} tables/);
});
