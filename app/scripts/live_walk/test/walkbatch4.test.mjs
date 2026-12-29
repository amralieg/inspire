import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, unresolved, sameParams, effective, inspireTask, BUILT } from '../walkbatch4.mjs';

const ROWS = ['REQ-1592', 'REQ-1593', 'REQ-1594', 'REQ-1596', 'REQ-1597', 'REQ-1598', 'REQ-1601', 'REQ-247', 'REQ-251', 'REQ-326', 'REQ-327', 'REQ-332', 'REQ-346', 'REQ-374'];

test('NEWWALK-3: the batch enumerates a step for every row id exactly once', () => {
  assert.deepEqual(STEPS.map((s) => s.req).sort(), [...ROWS].sort());
  assert.ok(STEPS.every((s) => typeof s.fn === 'function'));
});

test('NEWWALK-3: a row without its prerequisite argument is FAIL BLOCKED, never a silent pass', async () => {
  for (const s of STEPS.filter((x) => x.req !== 'REQ-1597')) {
    const r = await s.fn({ page: null, vp: 'desktop' });
    assert.equal(r.ok, false, s.req);
    assert.match(r.evidence, /^BLOCKED/, s.req);
  }
});

test('REQ-1592/1594 helpers: unresolved templates and param drift are caught', () => {
  assert.deepEqual(unresolved({ a: '{{tasks.g.values.x}}', b: 'ok' }), ['a']);
  assert.deepEqual(unresolved({ a: 'x' }), []);
  assert.deepEqual(sameParams({ a: '1', '14_session_id': '1', inspire_params_ref: 'r' }, { a: '1', '14_session_id': '2' }), []);
  assert.deepEqual(sameParams({ a: '1', b: '2' }, { a: '1', b: '3' }), ['b']);
  assert.deepEqual(effective({ a: '1' }, { b: '2' }), { a: '1', b: '2' });
  assert.equal(inspireTask([{ key: 'generate_demo_data', params: {} }, { key: 'inspire_discovery', params: { '14_session_id': '9' } }]).key, 'inspire_discovery');
  assert.ok(BUILT.includes('ready'));
});
