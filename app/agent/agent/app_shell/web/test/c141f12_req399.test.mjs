import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explainInPlace, routeExplain } from '../src/genieAsk.js';

const pageWrap = (sink) => (kind, title, context, opts) => sink({ kind, title, context, inPlace: !!opts?.inPlace });

test('REQ-399 a record Explain answers in place and never opens the Genie panel', async () => {
  let opened = 0;
  const asked = [];
  const appExplain = (request) => routeExplain(request, () => { opened += 1; }, (r) => { asked.push(r); return { text: 'because' }; });
  const answer = await explainInPlace(pageWrap(appExplain), 'Row 7', { key: 'k7' });
  assert.equal(opened, 0);
  assert.equal(asked.length, 1);
  assert.equal(asked[0].inPlace, true);
  assert.deepEqual(answer, { text: 'because' });
});

test('REQ-399 an Explain that is not in place still opens the Genie panel', () => {
  let opened = 0;
  routeExplain({ kind: 'chart', inPlace: false }, () => { opened += 1; }, () => null);
  assert.equal(opened, 1);
});
