import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dataFiltersProblem } from '../dataFiltersCheck.mjs';
test('REQ-171: a page without the expected Data Filters line fails; the line passes', () => {
  assert.match(dataFiltersProblem([], 'region=all except Nowhere'), /no Data Filters line/);
  assert.match(dataFiltersProblem(['Data Filters: other: x'], 'region=all except Nowhere'), /no Data Filters line/);
  assert.equal(dataFiltersProblem(['Data Filters: region: all except Nowhere'], 'region=all except Nowhere'), '');
  assert.equal(dataFiltersProblem(['Data Filters\nregion: all except Nowhere'], 'region=all except Nowhere'), '');
  assert.equal(dataFiltersProblem([], ''), '');
});
test('REQ-171: the review R02 row calls the check', () => {
  assert.match(readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8'), /dataFiltersProblem\(/);
});
