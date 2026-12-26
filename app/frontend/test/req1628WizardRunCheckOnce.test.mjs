import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeApiFetch } from '../src/lib/apiClient.js';
import { askRunCheckRaising } from '../src/lib/runCheckAsk.js';
import { subscribePermissions } from '../src/lib/permissionBus.js';

const grants = [{ statements: ['GRANT SELECT ON TABLE `main`.`s`.`req1628once` TO `app-sp`;'], principal: 'app-sp' }];

test('REQ-1628: the wizard run check refused with 403 raises the grant ask exactly once', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Permission required', permissions: grants }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  subscribePermissions(() => {})();
  const raised = [];
  const off = subscribePermissions((permissions, extra, opts) => raised.push(permissions));
  try {
    let caught = null;
    await askRunCheckRaising(makeApiFetch({ token: 't' }), '{}', {}).catch((e) => { caught = e; });
    assert.equal(caught?.status, 403);
    assert.equal(raised.length, 1);
  } finally {
    off();
    globalThis.fetch = realFetch;
  }
});

test('REQ-1628: StartWizard asks through the single-raise helper and neither turns raise on nor raises again', () => {
  const src = readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /askRunCheckRaising\(apiFetch,/);
  assert.doesNotMatch(src, /askRunCheck\(apiFetch,[^)]*raise:\s*true/);
  assert.doesNotMatch(src, /raisePermissions\(e\?\.body\?\.permissions\)/);
});
