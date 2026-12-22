// REQ-527 (Amr: "what happen to the new generated app design, did it implement"; walk q1202r5 failed the tour after Make it yours).
// Runs the code path App.jsx uses to open the tour (autoTourOpens): never over the Make it yours questions, opens once they are answered,
// stays shut for Just the visuals and I'm an expert, never reopens a seen tour. Fail-first: before this change autoTourOpens did not exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { autoTourOpens } from '../src/onboarding.js';

const ANSWERED = { workMode: 'auto', help: 'guide', motion: 'calm' };
const UNANSWERED = { workMode: '', help: '', motion: '' };
const ctx = { asked: '', automated: false };
const seen = new Set();
// The real tourDue rule (tourStart.js) without its JSX imports: asked=1 always opens; autoOpen gates; a seen key stays shut.
const due = (key) => (autoOpen) => autoOpen && !seen.has(key);
const opens = (over = {}) => autoTourOpens({ tourAt: 'k1', touring: '', prefs: ANSWERED, due: due('k1'), ctx, ...over });

test('must-keep: after Make it yours is answered with Show me around, the tour opens by itself, once', () => {
  seen.clear();
  assert.equal(opens(), true);
  seen.add('k1');
  assert.equal(opens(), false, 'a seen tour does not reopen');
});

test('must-fail: the tour never opens over the unanswered questions, then opens as soon as they are answered', () => {
  seen.clear();
  assert.equal(opens({ prefs: UNANSWERED }), false, 'questions first');
  assert.equal(opens({ prefs: ANSWERED }), true, 'tour right after');
});

test('must-keep: Just the visuals and I am an expert keep it shut; a page with no tour or a tour already open stays shut', () => {
  seen.clear();
  for (const help of ['visuals', 'expert']) assert.equal(opens({ prefs: { ...ANSWERED, help } }), false, help);
  assert.equal(opens({ tourAt: '' }), false);
  assert.equal(opens({ touring: 'todo' }), false);
});
