import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerLabel, plainWords } from '../src/format.js';

test('a Genie answer column names its aggregate in words, never with the SQL function or the raw alias', () => {
  assert.equal(answerLabel('sum(incremental_value)'), 'Total incremental value');
  assert.equal(answerLabel('avg(roi)'), 'Average roi');
  assert.equal(answerLabel('count(distinct community)'), 'Count distinct community');
  assert.equal(answerLabel('avg_roi'), 'Avg roi');
  assert.equal(answerLabel('category'), 'Category');
  assert.equal(answerLabel(undefined), undefined);
});

test('REQ-053: an upper-case SQL alias reads in plain words with its aggregate named', () => {
  assert.equal(answerLabel('SUM INCREMENTAL VALUE'), 'Total incremental value');
  assert.equal(answerLabel('AVG_ROI'), 'Average roi');
  assert.equal(answerLabel('REGION'), 'Region');
});

test('REQ-059: the discovery mode name never reaches a label, with or without its parenthesis', () => {
  assert.equal(plainWords('Revenue (AI Enhanced Discovery reads it)'), 'Revenue');
  assert.equal(plainWords('AI Enhanced Discovery coverage'), 'Discovery coverage');
  assert.equal(plainWords('Revenue by region'), 'Revenue by region');
});
