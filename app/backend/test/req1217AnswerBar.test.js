const test = require('node:test');
const assert = require('node:assert/strict');
const LB = require('../lib/launchBoard');

const BAR_MS = 3000;
const slow = (ms) => () => new Promise((r) => setTimeout(() => r({ ok: true }), ms));

test('REQ-1217: a launch that is still starting answers 202 inside the 3000 ms bar', async () => {
  const board = LB.createLaunchBoard();
  const entry = board.start('o|k1217', 'o', async () => { await slow(BAR_MS + 1500)(); return { status: 200, body: {} }; });
  const started = Date.now();
  const got = await board.within(entry, LB.answerMs());
  assert.equal(got, null);
  assert.ok(Date.now() - started < BAR_MS, `held ${Date.now() - started} ms`);
});
