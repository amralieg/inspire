import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeApiFetch } from '../src/lib/apiClient.js';
import { askRunCheck } from '../src/lib/runCheckAsk.js';
import { raisePermissions, subscribePermissions } from '../src/lib/permissionBus.js';

const grants = [{ statements: ['GRANT SELECT ON TABLE `main`.`s`.`req1628` TO `app-sp`;'], principal: 'app-sp' }];

async function refusedCheck(options) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Permission required', permissions: grants }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  subscribePermissions(() => {})();
  const opened = [];
  const off = subscribePermissions((permissions, extra, opts = {}) => opened.push({ quiet: Boolean(opts.quiet) }));
  try {
    let caught = null;
    try { await askRunCheck(makeApiFetch({ token: 't' }), '{}', options); } catch (err) { caught = err; }
    return { caught, opened, off };
  } finally {
    globalThis.fetch = realFetch;
  }
}

test('REQ-1628: a run check refused with 403 raises nothing itself; the caller raises the dialog once', async () => {
  const { caught, opened, off } = await refusedCheck();
  assert.equal(caught?.status, 403);
  assert.equal(caught.body.permissions.length, 1);
  assert.equal(opened.length, 0, 'the check never opens the dialog itself');
  raisePermissions(caught.body.permissions, {}, { explicit: true });
  off();
  assert.deepEqual(opened.map((o) => o.quiet), [false], 'one raise per failed check');
});

test('REQ-1625: the run check RunsPlanStep asks keeps raise false (askRunCheck default), and the step never turns it on', () => {
  const step = readFileSync(new URL('../src/components/startWizard/RunsPlanStep.jsx', import.meta.url), 'utf8');
  assert.match(step, /askRunCheck\(apiFetch,/);
  assert.doesNotMatch(step, /raise:\s*true/);
  const ask = readFileSync(new URL('../src/lib/runCheckAsk.js', import.meta.url), 'utf8');
  assert.match(ask, /raise = false/);
});

test('REQ-1625: RunsPlanStep run check is refused without opening the dialog', async () => {
  const { caught, opened, off } = await refusedCheck({ raise: false });
  off();
  assert.equal(caught?.dialog, false);
  assert.equal(opened.length, 0);
});
