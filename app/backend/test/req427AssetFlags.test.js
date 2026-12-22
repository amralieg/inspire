// REQ-427 (amended by REQ-459): each use case shows App, Dashboard, Lakebase (and Genie) as Yes or No from what Inspire recorded; no DBU figure.
const test = require('node:test');
const assert = require('node:assert/strict');
const { assetFlagsOf, assetFlagsView } = require('../lib/useCaseAssets');

const OWNER = ['owner', 'example.com'].join('@');
const row = (id, extra = {}) => ({ session_id: '42', use_case_id: id, spec_version: 1, status: 'ready', created_by: OWNER,
  updated_at: '2026-11-12T04:00:00Z', spec_json: '{}', asset_status: JSON.stringify({}), ...extra });

test('REQ-427 must-keep: a built use case reports App, Dashboard, Lakebase and Genie as yes, and carries no DBU field', () => {
  const view = assetFlagsView([row('N01-U01', { app_name: 'a', app_url: 'https://a.example.com', dashboard_id: 'd1', genie_space_id: 'g1',
    lakebase_project_id: 'lb1', alert_id: 'al1', asset_status: JSON.stringify({ app: { state: 'ready' } }) })]);
  assert.deepEqual(view['N01-U01'], { app: true, dashboard: true, lakebase: true, genie: true, alert: true });
  assert.ok(!Object.keys(view['N01-U01']).some((k) => /dbu/i.test(k)));
});

test('REQ-427 must-fail: a use case that built only a dashboard, or never built, is no for the rest', () => {
  assert.deepEqual(assetFlagsOf([row('N01-U02', { dashboard_id: 'd2' })]), { app: false, dashboard: true, lakebase: false, genie: false, alert: false });
  assert.deepEqual(assetFlagsOf([row('N01-U03', { status: 'failed' })]), { app: false, dashboard: false, lakebase: false, genie: false, alert: false });
});

test('REQ-427: a deleted dashboard is no longer held', () => {
  const gone = row('N01-U01', { dashboard_id: 'd1', asset_status: { dashboard: { state: 'deleted' } } });
  assert.equal(assetFlagsOf([gone]).dashboard, false);
});
