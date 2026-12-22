import test from 'node:test';
import assert from 'node:assert/strict';
import { secondsToFirstCard } from '../walkpick.mjs';

const fake = (cardsAtPoll) => {
  let clock = 0; let polls = 0;
  const page = {
    locator: (sel) => ({ count: async () => (sel.includes('data-use-case-row') ? 5 : sel.includes('data-live-use-case') ? (cardsAtPoll[Math.min(polls++, cardsAtPoll.length - 1)]) : 0) }),
    waitForTimeout: async (ms) => { clock += ms; },
  };
  return { page, now: () => clock * 1 };
};

test('REQ-1423: the first-use-case time is read from the Monitoring board cards, not the Results rows that exist from the start', async () => {
  const { page, now } = fake([0, 0, 0, 2]);
  const r = await secondsToFirstCard(page, async () => 'board', '[data-live-use-case]', { stepMs: 3000, now });
  assert.equal(r.first, 9, 'three empty polls of 3 s pass before the first card');
});

test('REQ-1423: a board that never shows a card reports no time instead of a Results-row time', async () => {
  const { page, now } = fake([0]);
  const r = await secondsToFirstCard(page, async () => 'board', '[data-live-use-case]', { steps: 5, stepMs: 3000, now });
  assert.equal(r.first, null);
  assert.equal(r.snaps.length, 1);
});
