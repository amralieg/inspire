const test = require('node:test');
const assert = require('node:assert/strict');
const { createLaunchBoard } = require('../lib/launchBoard');

test('REQ-0860: a second press of the same launch by the same person joins the first and runs the work once', async () => {
  const board = createLaunchBoard();
  let runs = 0;
  const work = async () => { runs += 1; return { status: 200, body: { ok: true } }; };
  const first = board.start('a@x|route:k', 'a@x', work);
  const second = board.start('a@x|route:k', 'a@x', work);
  assert.equal(second.id, first.id);
  await board.within(first, 1000);
  assert.equal(runs, 1);
});

test('REQ-0860: another person with the same key starts their own launch (must-keep)', async () => {
  const board = createLaunchBoard();
  let runs = 0;
  const work = async () => { runs += 1; return { status: 200, body: {} }; };
  const a = board.start('a@x|route:k', 'a@x', work);
  const b = board.start('b@x|route:k', 'b@x', work);
  assert.notEqual(a.id, b.id);
  await Promise.all([board.within(a, 1000), board.within(b, 1000)]);
  assert.equal(runs, 2);
});
