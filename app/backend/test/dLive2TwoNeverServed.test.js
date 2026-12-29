const test = require('node:test');
const assert = require('node:assert/strict');

const row = (v) => ({ session_id: 's1', use_case_id: 'UC1', spec_version: v, status: 'failed', app_name: `churn-v${v}`, app_url: `https://v${v}.example.test`,
  updated_at: `2026-11-15T0${v}:00:00Z`, spec_json: { use_case_name: 'Churn', outputs: { app: true } }, asset_status: { app: { state: 'failed', spec_version: v } } });

test('D-LIVE2: with two builds whose Apps never served, the newest build App is the one shown, in any row order', () => {
  const I = require('../lib/inspireImplement');
  for (const rows of [[row(1), row(2)], [row(2), row(1)]]) {
    assert.deepEqual(I.liveAppOf(rows), { name: 'churn-v2', url: 'https://v2.example.test', version: 2 });
    assert.equal(I.liveCarriedAssets(rows).app, 'churn-v2');
  }
});

test('D-LIVE2: once an older version has served, it stays live over a newer never-served build', () => {
  const I = require('../lib/inspireImplement');
  const served = { ...row(1), status: 'ready', asset_status: { app: { state: 'ready', spec_version: 1, snapshot: true } } };
  assert.equal(I.liveAppOf([served, row(2)]).version, 1);
});
