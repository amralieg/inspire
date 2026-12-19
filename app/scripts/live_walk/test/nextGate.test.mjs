// REQ-293 walker: Include selected runs only after the Classify step finished, so a table the classifier excludes late is still included.
import test from 'node:test';
import assert from 'node:assert/strict';
import { includeExcluded, CLASSIFYING } from '../nextGate.mjs';

function fakePage(order) {
  const item = { count: async () => 1, getByRole: () => ({ check: async () => order.push('check') }) };
  const list = { locator: () => item, getByRole: () => ({ click: async () => order.push('include') }) };
  return {
    getByText: (re) => { assert.equal(re, CLASSIFYING); return { first: () => ({ waitFor: async (o) => { assert.equal(o.state, 'detached'); order.push('classified'); } }) }; },
    locator: () => list,
  };
}

test('includeExcluded waits for Classifying to end before it ticks and includes', async () => {
  const order = [];
  const moved = await includeExcluded(fakePage(order), ['c.s.store_sales']);
  assert.deepEqual(moved, ['c.s.store_sales']);
  assert.deepEqual(order, ['classified', 'check', 'include']);
});

test('the wait matches the Classify progress text', () => {
  assert.match('Classifying your catalogs 2 of 2', CLASSIFYING);
});
