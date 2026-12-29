import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, alertIdOf } from '../walknew2.mjs';

const ROWS = ['REQ-1408', 'REQ-1441', 'REQ-147', 'REQ-1478', 'REQ-1482', 'REQ-1483', 'REQ-1485', 'REQ-1533', 'REQ-1558', 'REQ-1571', 'REQ-1572', 'REQ-1573', 'REQ-1589', 'REQ-1591'];

test('walknew2 enumerates one step per row id', () => {
  assert.deepEqual(STEPS.map((s) => s.req).sort(), [...ROWS].sort());
  for (const s of STEPS) assert.equal(typeof s.fn, 'function');
});

test('walknew2 run-based rows are BLOCKED, never PASS, without their run id', async () => {
  for (const req of ['REQ-147', 'REQ-1482', 'REQ-1483', 'REQ-1485', 'REQ-1573']) {
    const r = await STEPS.find((s) => s.req === req).fn({ page: null });
    assert.equal(r.ok, false, req);
    assert.match(r.evidence, /^BLOCKED: /, req);
  }
});

test('walknew2 reads an alert id from an alert link', () => {
  assert.equal(alertIdOf('https://h/sql/alerts/0123abcd-4567-89ab-cdef-0123456789ab?o=1'), '0123abcd-4567-89ab-cdef-0123456789ab');
  assert.equal(alertIdOf(''), '');
});
