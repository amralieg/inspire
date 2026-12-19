// REQ-285 REQ-288 REQ-330: walker route and Ask Genie input come from the built MVP, not hardcoded values.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { workRoute, needsOpen, ASK_INPUT } from '../mvpRoute.mjs';
test('route follows the built use case and defaults to the entity-matching one', () => {
  assert.equal(workRoute({}), '/#/ai003uc002/work');
  assert.equal(workRoute({ route: 'AI015UC001' }), '/#/ai015uc001/work');
});
test('the Ask input is not opened through a Maximize/Close button', () => { assert.equal(needsOpen(1), false); assert.equal(needsOpen(0), true); assert.match(ASK_INPUT, /Ask Genie/); });
test('no walker hardcodes a use case route or the aside[...] input', () => {
  for (const f of ['mvpwalk285.mjs', 'mvpwalk288.mjs', 'walkask330.mjs']) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /ai015uc001/, f); assert.doesNotMatch(s, /aside\[aria-label="Ask Genie"\] input/, f);
  }
});
test('REQ-330 walker: table cell tabs are not a dump, a tab dump outside the table is', async () => {
  const { checkAnswer, textOutsideTables } = await import('../askAnswer.mjs');
  const table = 'A\tB\nx\ty';
  const ok = { headers: ['A', 'B'], rowCells: [2], tables: 1 };
  assert.deepEqual(checkAnswer({ ...ok, text: textOutsideTables(`Here:\n${table}\nDone`, [table]) }), []);
  assert.deepEqual(checkAnswer({ ...ok, text: textOutsideTables(`Here:\n${table}\nA\tB\nx\ty`, [table]) }), ['answer holds a tab-separated dump']);
});
test('REQ-288 walker: batch undo baseline is read from the page, not a hardcoded count; 285 no longer holds 288 rows', () => {
  const s = readFileSync(new URL('../mvpwalk288.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(s, /c\.Open <= \d+/);
  assert.doesNotMatch(readFileSync(new URL('../mvpwalk285.mjs', import.meta.url), 'utf8'), /REQ288_/);
});
