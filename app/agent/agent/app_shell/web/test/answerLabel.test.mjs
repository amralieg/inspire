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

test('REQ-053: an upper-cased SQL alias reads as plain words and COUNT(*) is just Count', () => {
  assert.equal(answerLabel('SUM INCREMENTAL VALUE'), 'Total incremental value');
  assert.equal(answerLabel('AVG ROI'), 'Average roi');
  assert.equal(answerLabel('COUNT(*)'), 'Count');
  assert.equal(answerLabel('SUM(INCREMENTAL_VALUE)'), 'Total incremental value');
});

test('REQ-053 guard: every Genie answer header reads as plain words, with no upper-case SQL alias left', () => {
  for (const raw of ['SUM INCREMENTAL VALUE', 'AVG ROI', 'MAX LOSS RATE', 'COUNT(*)', 'SUM(INCREMENTAL_VALUE)', 'MIN(COST)', 'total_cost']) {
    const out = answerLabel(raw);
    assert.ok(out && out !== out.toUpperCase() && !/[()_]/.test(out), `${raw} -> ${out}`);
    assert.match(out, /^[A-Z][a-z]/, `${raw} -> ${out} starts as a sentence`);
  }
});

test('REQ-053 guard: upper-cased aliases map to the same plain words as the function form', () => {
  assert.equal(answerLabel('SUM INCREMENTAL VALUE'), 'Total incremental value');
  assert.equal(answerLabel('COUNT(*)'), 'Count');
  assert.equal(answerLabel('AVG ROI'), answerLabel('avg(roi)'));
});

test('REQ-059: the discovery mode name never reaches a label, with or without its parenthesis', () => {
  assert.equal(plainWords('Revenue (AI Enhanced Discovery reads it)'), 'Revenue');
  assert.equal(plainWords('AI Enhanced Discovery coverage'), 'Discovery coverage');
  assert.equal(plainWords('Revenue by region'), 'Revenue by region');
});

test('REQ-059: the discovery mode name never reaches a label, with or without its parenthesis', () => {
  assert.equal(plainWords('Revenue (AI Enhanced Discovery reads it)'), 'Revenue');
  assert.equal(plainWords('AI Enhanced Discovery coverage'), 'Discovery coverage');
  assert.equal(plainWords('Revenue by region'), 'Revenue by region');
});
