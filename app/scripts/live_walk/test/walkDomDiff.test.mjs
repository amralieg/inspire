import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sameFlowVerdict, shapeOf } from '../walkDomDiff.mjs';

const el = (tagName, attrs = {}, children = [], text = '') => ({ tagName, text, attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })), children });
const stepper = (labels, ids) => el('OL', { 'data-wizard-stepper': '' }, labels.map((label, i) => el('LI', { 'data-wiz-step': ids[i], class: 'x' }, [], label)));

test('REQ-671: the same flow is GREEN whatever the words say, and the DOM diff names a step that is missing', () => {
  const find = shapeOf(stepper(['Business', 'Data', 'Goals'], ['a', 'b', 'c']));
  const choose = shapeOf(stepper(['Company', 'Tables', 'Aims'], ['a', 'b', 'c']));
  assert.equal(sameFlowVerdict(find, choose).colour, 'GREEN');
  const fewer = shapeOf(stepper(['Business', 'Data'], ['a', 'b']));
  const got = sameFlowVerdict(find, fewer);
  assert.equal(got.colour, 'RED');
  assert.deepEqual(got.diff.map((d) => d.second), [null]);
});

test('REQ-671: a step with the same label but another id, or a reordered step, is RED; an empty capture is AMBER, never GREEN', () => {
  const base = shapeOf(stepper(['A', 'B'], ['x', 'y']));
  assert.equal(sameFlowVerdict(base, shapeOf(stepper(['A', 'B'], ['x', 'z']))).colour, 'RED');
  assert.equal(sameFlowVerdict(base, shapeOf(stepper(['A', 'B'], ['y', 'x']))).colour, 'RED');
  assert.equal(sameFlowVerdict(base, []).colour, 'AMBER');
  assert.equal(sameFlowVerdict(undefined, undefined).colour, 'AMBER');
});

test('REQ-671: the current-step mark does not count as a difference between two paths', () => {
  const on = (i) => el('OL', {}, [0, 1].map((n) => el('LI', n === i ? { 'aria-current': 'step', 'data-wiz-step': String(n) } : { 'data-wiz-step': String(n) })));
  assert.equal(sameFlowVerdict(shapeOf(on(0)), shapeOf(on(1))).colour, 'GREEN');
});

test('REQ-671: the REQ-600 walk grades the same-path check on the DOM diff of the stepper, not on dialog text', () => {
  const walk = readFileSync(new URL('../walk600.mjs', import.meta.url), 'utf8');
  assert.match(walk, /sameFlowVerdict\(/);
  assert.match(walk, /\[data-wizard-stepper\]/);
  assert.match(walk, /shapeOf\.toString\(\)/);
});
