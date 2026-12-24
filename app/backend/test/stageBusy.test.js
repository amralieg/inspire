const test = require('node:test');
const assert = require('node:assert/strict');
const { stageBusyOf, stageBusyStatement } = require('../lib/sqlInputs');

test('REQ-1555: a stage lasts its steps busy time, not first-to-last write; overlaps and idle gaps are not counted', () => {
  const rows = [
    { stage: 'Review', started_at: '2026-01-02 10:00:00', ended_at: '2026-01-02 10:00:20', duration_ms: 20000 },
    { stage: 'Review', started_at: '2026-01-02 10:00:10', ended_at: '2026-01-02 10:00:30', duration_ms: 20000 },
    { stage: 'Review', started_at: '2026-01-02 10:47:00', ended_at: '2026-01-02 10:47:05', duration_ms: 5000 },
    { stage: 'Gates', started_at: '2026-01-02 09:00:00', ended_at: null, duration_ms: 300000 },
  ];
  assert.deepEqual(stageBusyOf(rows), [{ name: 'Gates', ms: 300000 }, { name: 'Review', ms: 35000 }]);
});

test('REQ-1555: a long single step keeps its full time', () => {
  assert.deepEqual(stageBusyOf([{ stage: 'S', started_at: '2026-01-02T10:00:00Z', ended_at: '2026-01-02T10:05:00Z' }]), [{ name: 'S', ms: 300000 }]);
});

test('REQ-1555: the statement reads the step ledger of one session', () => {
  assert.match(stageBusyStatement('`c`.`s`.`__inspire_step_ledger`', 42).sql, /FROM `c`\.`s`\.`__inspire_step_ledger` WHERE session_id = 42/);
});
