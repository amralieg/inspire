// D-C52-20 (REQ-023): the person who launched a session may rename its use cases; everyone else stays manager-only.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const READER = 'reader@example.com';
const OWNER = 'owner@example.com';
const BOSS = 'boss@example.com';
const body = { inspire_database: S.APP_DB, warehouse_id: 'wh1', session_id: '7501', use_case_id: 'N01-U01', name: 'Renamed' };
const rename = (person) => S.request('POST', '/api/inspire/usecase-name', { person, body });
const policyRefusal = (got) => got.status === 403 && Boolean(got.data && got.data.policy);

test('rename: a person who did not launch the session is refused by the policy, the launcher and a manager are not', async () => {
  S.reset({ managers: [BOSS], launchers: { 7501: OWNER }, sessionLaunchers: { 7501: OWNER } });
  const refused = await rename(READER);
  assert.equal(policyRefusal(refused), true, `a non-launcher non-manager was not refused: ${refused.status} ${refused.text.slice(0, 200)}`);
  assert.equal(refused.data.policy.rule, 'launcher');
  const launcher = await rename(OWNER);
  assert.equal(policyRefusal(launcher), false, `the launcher was refused: ${launcher.text.slice(0, 200)}`);
  const manager = await rename(BOSS);
  assert.equal(policyRefusal(manager), false, `a manager was refused: ${manager.text.slice(0, 200)}`);
});

test('session row: mayRename true for the launcher and a manager, false for a reader', async () => {
  S.reset({ notebookPresent: true, managers: [BOSS], launchers: { 7501: OWNER }, sessionLaunchers: { 7501: OWNER },
    sessionList: [{ session_id: '7501', business_name: 'Acme', completed_percent: 100, create_at: '2026-11-01', business_runs: 1, business_rank: 1 }] });
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1', all: '1' });
  const mayRename = async (person) => {
    const got = await S.request('GET', `/api/inspire/sessions?${q}`, { person });
    assert.equal(got.status, 200, got.text.slice(0, 300));
    return JSON.parse(got.text).sessions.find((s) => String(s.session_id) === '7501').mayRename;
  };
  assert.equal(await mayRename(READER), false);
  assert.equal(await mayRename(OWNER), true);
  assert.equal(await mayRename(BOSS), true);
});
