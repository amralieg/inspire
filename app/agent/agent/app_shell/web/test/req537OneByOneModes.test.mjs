// REQ-537: One by one mode (2 to 5 steps, the decision last) with a switch to all-records mode. Page.jsx reads stepsOf and modeOf; Focus.jsx renders the steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mutated, realSrc } from './mutate.mjs';

const step = (id, kind) => ({ id, question: `Q ${id}?`, kind });
const spec = (n) => ({ steps: Array.from({ length: n }, (_, i) => step(`s${i + 1}`, i === n - 1 ? 'decide' : 'show')) });

// The proof the row stands on: maximum 5 steps, and the saved choice or the size of the list picks the mode.
function proof(m) {
  assert.equal(m.stepsOf(spec(5)).length, 5, 'five steps is a wizard');
  assert.deepEqual(m.stepsOf(spec(6)), [], 'six steps is not a wizard: the page keeps its list');
  assert.deepEqual(m.stepsOf(spec(1)), [], 'one step is not a wizard');
  assert.equal(m.modeOf({ workMode: 'all' }, 3), 'all', 'the user switches to all records');
  assert.equal(m.modeOf({ workMode: 'one' }, 500), 'one', 'the user stays in one by one');
  assert.equal(m.modeOf({}, 20), 'one');
  assert.equal(m.modeOf({}, 21), 'all');
}

test('REQ-537 must-keep: the real focus.js delivers the 5-step cap and the one/all mode switch', async () => {
  proof(await realSrc('focus.js'));
});

test('REQ-537 must-fail: a planted cap of 8 steps is caught by the same proof', async () => {
  const bad = await mutated('focus.js', 'steps.length > 5', 'steps.length > 8');
  assert.throws(() => proof(bad));
});

test('REQ-537 call sites: Page.jsx decides the mode and Focus.jsx offers the switch to all records', () => {
  const page = readFileSync(new URL('../src/Page.jsx', import.meta.url), 'utf8');
  const focus = readFileSync(new URL('../src/Focus.jsx', import.meta.url), 'utf8');
  assert.match(page, /modeOf\(/);
  assert.match(page, /stepsOf\(/);
  assert.match(focus, /FOCUS_MODE/);
  assert.match(focus, /stepsOf\(spec\)/);
});
