import test from 'node:test';
import assert from 'node:assert/strict';
import { verdictOf, PILLARS } from '../value_persona_grade.mjs';

const full = { top_value: 100, value_math: 100, plausibility: 100, mvp_works: 100, story: 100, deal_ready: 100 };

test('REQ-594j the verdict scores the four pillars', () => {
  const v = verdictOf(full);
  assert.deepEqual(Object.keys(v.pillars), Object.keys(PILLARS));
  assert.equal(Object.keys(v.pillars).length, 4);
  assert.equal(v.pass, true);
});

test('REQ-594j one weak pillar fails the pack even when the total clears the bar', () => {
  const v = verdictOf({ ...full, value_math: 55, plausibility: 55 });
  assert.ok(v.score >= 80);
  assert.deepEqual(v.weakPillars, ['value_accuracy']);
  assert.equal(v.pass, false);
});
