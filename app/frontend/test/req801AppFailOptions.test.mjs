import test from 'node:test';
import assert from 'node:assert/strict';
import { appStatusRows } from '../src/lib/implementWizard.js';

// REQ-801: a generated App that failed to deploy or crashed offers options, not only the raw state.
const base = { ok: true, app_state: 'RUNNING', compute_state: 'ACTIVE', deployment_state: 'SUCCEEDED' };
const said = (rows) => rows.find(([k]) => k === 'What you can do')?.[1] || '';

test('REQ-801: a failed deployment and a crashed App each list what to do and name Report issue', () => {
  for (const bad of [{ deployment_state: 'FAILED', deployment_message: 'boom' }, { app_state: 'CRASHED' }]) {
    assert.match(said(appStatusRows({ ...base, ...bad })), /Try again.*without the App.*Report issue/);
  }
});

test('REQ-801: a healthy App shows no options row', () => {
  assert.equal(said(appStatusRows(base)), '');
});
