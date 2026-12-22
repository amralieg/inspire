import test from 'node:test';
import assert from 'node:assert/strict';
import { groupingOneValueText } from '../src/lib/runScope.js';

const profile = { columns: [{ name: 'region', distinct: 1 }, { name: 'country', distinct: 6 }, { name: 'segment', distinct: 1 }] };

test('D-NESTGROUP a constant coarse column in a nested grouping is not refused, the finer column still groups', () => {
  assert.equal(groupingOneValueText({ value: 'region, country', columns: ['region', 'country'] }, profile), '');
});

test('D-NESTGROUP a grouping whose every column holds one value is still refused, naming each', () => {
  assert.equal(groupingOneValueText({ value: 'region, segment', columns: ['region', 'segment'] }, profile),
    'region has one value in this data, so it makes one group. segment has one value in this data, so it makes one group. Pick Whole data as one group or another column.');
  assert.equal(groupingOneValueText({ value: 'region', columns: ['region'] }, profile),
    'region has one value in this data, so it makes one group. Pick Whole data as one group or another column.');
});
