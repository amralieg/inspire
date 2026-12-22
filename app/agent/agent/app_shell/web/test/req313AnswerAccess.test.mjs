import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resultFailure } from '../src/genieAsk.js';
import { WAITING_FOR_ACCESS_CODE } from '../src/api.js';

test('REQ-313: an access refusal while loading an answer table carries the waiting detail for the access dialog', () => {
  const error = Object.assign(new Error('no access'), { code: WAITING_FOR_ACCESS_CODE, detail: { tables: ['a.b.c'] } });
  const out = resultFailure({ rows: [] }, error);
  assert.deepEqual(out.result_waiting, { tables: ['a.b.c'] });
  assert.equal(out.result_error, 'no access');
});

test('REQ-313: any other failure stays a plain note', () => {
  assert.equal(resultFailure({ rows: [] }, new Error('boom')).result_waiting, null);
});
