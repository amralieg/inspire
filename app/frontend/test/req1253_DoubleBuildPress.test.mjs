import test from 'node:test';
import assert from 'node:assert/strict';
import { trackBuildSubmit } from '../src/lib/implementControl.js';

test('REQ-1253: a second Build press for a use case already submitting sends nothing and shares the answer', async () => {
  let sent = 0;
  const send = () => { sent += 1; return new Promise((done) => setTimeout(() => done({ use_case_id: 'uc-d', spec_version: 1 }), 20)); };
  const spec = { use_case_id: 'uc-d', use_case_name: 'Double' };
  const [a, b] = await Promise.all([trackBuildSubmit(spec, send), trackBuildSubmit(spec, send)]);
  assert.equal(sent, 1);
  assert.deepEqual(a, b);
  await trackBuildSubmit(spec, send);
  assert.equal(sent, 2);
});

test('REQ-1253: a failed submit lets the next press send again', async () => {
  let sent = 0;
  const spec = { use_case_id: 'uc-e', use_case_name: 'Fail' };
  await assert.rejects(trackBuildSubmit(spec, async () => { sent += 1; throw new Error('no'); }));
  await trackBuildSubmit(spec, async () => { sent += 1; return { use_case_id: 'uc-e', spec_version: 1 }; });
  assert.equal(sent, 2);
});
