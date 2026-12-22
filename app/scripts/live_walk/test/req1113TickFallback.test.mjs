import test from 'node:test';
import assert from 'node:assert/strict';
import { tickTables } from '../walkpick.mjs';

const fakePage = (state) => ({
  getByRole: () => ({
    waitFor: async () => {},
    count: async () => 1,
    scrollIntoViewIfNeeded: async () => {},
    check: async () => { state.checked = state.partial; throw new Error('timeout after toggle'); },
    isChecked: async () => state.checked,
    evaluate: async () => { state.clicks += 1; state.checked = !state.checked; },
  }),
  locator: () => ({ evaluateAll: async () => [] }),
  waitForTimeout: async () => {},
});

test('fallback click is skipped when check() already ticked the box before timing out', async () => {
  const st = { checked: false, partial: true, clicks: 0 };
  await tickTables(fakePage(st), ['c.s.t']);
  assert.equal(st.clicks, 0);
  assert.equal(st.checked, true);
});

test('fallback click still ticks a box check() could not reach', async () => {
  const st = { checked: false, partial: false, clicks: 0 };
  await tickTables(fakePage(st), ['c.s.t']);
  assert.equal(st.clicks, 1);
  assert.equal(st.checked, true);
});
