// REQ-0860, REQ-0861 (PRESENT): a second press of Start joins the run that is starting, and the joined press is told the session id the run
// really uses (the Monitor follows a session that has a run).
// must-keep: the real board joins the second press (same key, other session id) to the first launch.
// must-fail: a stub board that never joins gives each press its own launch, so two runs would start.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createLaunchBoard } = require('../lib/launchBoard');

const work = (sessionId) => async () => ({ status: 200, body: { session_id: sessionId } });

test('REQ-0860 must-keep: the real board joins a second press and answers the first press session id', async () => {
  const board = createLaunchBoard();
  const first = board.start('person|ask', 'p', work('5201'));
  const second = board.start('person|ask', 'p', work('5202'));
  assert.equal(second.id, first.id);
  const result = await second.settled;
  assert.equal(result.body.session_id, '5201', 'the joined press reads the session id of the run that really started');
});

test('REQ-0860 must-fail: a stub board that never joins starts a second run for the second press', async () => {
  const stub = { start: (key, owner, run) => ({ id: Math.random().toString(36), settled: Promise.resolve().then(run) }) };
  const first = stub.start('person|ask', 'p', work('5201'));
  const second = stub.start('person|ask', 'p', work('5202'));
  assert.notEqual(second.id, first.id, 'the planted stub is the double-launch defect');
  assert.equal((await second.settled).body.session_id, '5202');
});
