import test from 'node:test';
import assert from 'node:assert/strict';
import { openFolded } from './foldSupport.mjs';

function lateButton(delay) {
  const born = Date.now();
  const state = { clicks: 0 };
  const shown = () => Date.now() - born >= delay;
  const locator = {
    count: async () => (shown() ? 1 : 0),
    click: async () => { state.clicks += 1; },
    waitFor: async ({ timeout }) => {
      const end = Date.now() + timeout;
      while (!shown()) {
        if (Date.now() > end) throw new Error('timeout');
        await new Promise((r) => setTimeout(r, 10));
      }
    },
  };
  return { page: { getByRole: () => locator }, state };
}

test('REQ-429 openFolded waits for a late folded line before deciding it is absent', async () => {
  const { page, state } = lateButton(200);
  await openFolded(page, 'Result table');
  assert.equal(state.clicks, 1);
});

test('REQ-429 openFolded returns without a click when the line never shows', async () => {
  const state = { clicks: 0 };
  const locator = { count: async () => 0, click: async () => { state.clicks += 1; }, waitFor: async () => { throw new Error('timeout'); } };
  await openFolded({ getByRole: () => locator }, 'Result table');
  assert.equal(state.clicks, 0);
});
