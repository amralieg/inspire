import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unansweredQuestions, onboardDue, autoTourOpens } from '../src/onboarding.js';

test('REQ-527: the tour waits until every Make it yours question is answered', () => {
  assert.deepEqual(unansweredQuestions({ workMode: 'one', help: 'guide' }), ['motion']);
  assert.deepEqual(unansweredQuestions({ workMode: 'one', help: 'guide', motion: 'calm' }), []);
  assert.deepEqual(unansweredQuestions(null), ['work', 'help', 'motion']);
  assert.equal(onboardDue({ workMode: 'one' }, '1', false), true);
  const due = () => true;
  assert.equal(autoTourOpens({ tourAt: 'p', touring: false, prefs: { workMode: 'one' }, due, ctx: { asked: '1', automated: false } }), false);
  assert.equal(autoTourOpens({ tourAt: 'p', touring: false, prefs: { workMode: 'one', help: 'guide', motion: 'calm' }, due, ctx: { asked: '1', automated: false } }), true);
});
