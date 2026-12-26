import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeApiFetch } from '../src/lib/apiClient.js';
import { askRunCheck } from '../src/lib/runCheckAsk.js';
import { subscribePermissions } from '../src/lib/permissionBus.js';

const grants = [{ statements: ['GRANT SELECT ON TABLE `main`.`s`.`req1628once` TO `app-sp`;'], principal: 'app-sp' }];
const wizard = () => readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
const checkLine = () => wizard().split('\n').find((l) => l.includes('askRunCheck(apiFetch, body'));

test('REQ-1628: the wizard run check, asked with raise true, is refused with 403, raises once and keeps dialog true', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Permission required', permissions: grants }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  subscribePermissions(() => {})();
  const raised = [];
  const off = subscribePermissions((permissions) => raised.push(permissions));
  try {
    let caught = null;
    await askRunCheck(makeApiFetch({ token: 't' }), '{}', { raise: true }).catch((e) => { caught = e; });
    assert.equal(caught?.status, 403);
    assert.equal(caught.dialog, true);
    assert.equal(raised.length, 1);
  } finally {
    off();
    globalThis.fetch = realFetch;
  }
});

test('REQ-1628: the StartWizard run check keeps raise true and its catch never raises the grants a second time', () => {
  const line = checkLine();
  assert.ok(line, 'the wizard run check call is present');
  assert.match(line, /raise:\s*true/);
  assert.doesNotMatch(line, /raisePermissions\(/);
});
