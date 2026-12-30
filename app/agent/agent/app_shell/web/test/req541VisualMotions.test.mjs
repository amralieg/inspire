// REQ-541: 14 visual blocks (viz/index.js) and 10 motions (viz/motion.js) with a static end state. Pure parts run here; the rendered blocks run in viz.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mutated } from './mutate.mjs';

const MOTION_IDS = ['build', 'count_up', 'morph', 'pulse', 'slide', 'fill', 'trace', 'split_merge', 'zoom', 'reveal'];

function proof(m) {
  assert.deepEqual(Object.keys(m.MOTIONS).sort(), [...MOTION_IDS].sort(), 'ten motions');
  for (const id of MOTION_IDS) {
    assert.equal(m.motionState(id, 'lively', false).run, true, `${id} runs when lively`);
    assert.equal(m.motionState(id, 'off', false).run, false, `${id} has a static end state when Off`);
    assert.equal(m.motionState(id, 'lively', true).run, false, `${id} is static under reduced motion`);
    assert.equal(m.motionState(id, 'off', false).cls, '');
  }
  assert.equal(m.motionState('nope', 'lively', false).run, false);
  assert.equal(m.motionState('pulse', 'calm', false).calm, true);
}

test('REQ-541 must-keep: the real motion.js has 10 motions that stop for Off and reduced motion', async () => {
  // react is a CI dependency; the unmutated copy runs with a stub for it, so only the motion rules are under test.
  const KNOWN = "const known = Object.prototype.hasOwnProperty.call(MOTIONS, motion);";
  proof(await mutated('viz/motion.js', KNOWN, KNOWN));
});

test('REQ-541 must-fail: a motion that ignores Off is caught', async () => {
  const bad = await mutated('viz/motion.js', "known && level !== 'off' && !reduced", 'known && !reduced');
  assert.throws(() => proof(bad));
});

test('REQ-541 must-fail: a motion that ignores reduced motion is caught', async () => {
  const bad = await mutated('viz/motion.js', "known && level !== 'off' && !reduced", "known && level !== 'off'");
  assert.throws(() => proof(bad));
});

test('REQ-541 the 14 blocks are registered and Focus.jsx draws them from step.visual.block', () => {
  const idx = readFileSync(new URL('../src/viz/index.js', import.meta.url), 'utf8');
  const ids = ['bridge', 'strip', 'histogram', 'trend_band', 'ranked_bars', 'small_multiples', 'share_shift', 'before_after', 'funnel', 'network', 'map_pin', 'gauge', 'timeline', 'cohort_cards'];
  const body = /export const BLOCKS = \{([\s\S]*?)\};/.exec(idx)[1];
  for (const id of ids) assert.match(body, new RegExp(`\\b${id}:`), `${id} registered`);
  assert.equal([...body.matchAll(/\b[a-z_]+:/g)].length, 14);
  assert.match(readFileSync(new URL('../src/Focus.jsx', import.meta.url), 'utf8'), /BLOCKS\[step\.visual\.block\]/);
});
