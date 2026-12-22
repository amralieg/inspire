import test from 'node:test';
import assert from 'node:assert/strict';
import { groupingOneValueText } from '../src/lib/runScope.js';

const profile = { columns: [{ name: 'region', distinct: 1 }, { name: 'country', distinct: 5 }, { name: 'tier', distinct: 1 }] };

test('D-NESTGROUP a constant coarse column in a nested grouping is not refused', () => {
  assert.equal(groupingOneValueText({ value: 'region, country', columns: ['region', 'country'] }, profile), '');
});

test('D-NESTGROUP a grouping is refused when every one of its columns holds one value', () => {
  assert.match(groupingOneValueText({ value: 'region, tier', columns: ['region', 'tier'] }, profile), /region has one value.*tier has one value/);
});
