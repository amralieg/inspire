const test = require('node:test');
const assert = require('node:assert/strict');
const { assetFlagsOf } = require('../lib/useCaseAssets');

const built = (status) => ({ session_id: '1', use_case_id: 'U1', spec_version: 1, status: 'ready', app_name: 'a', dashboard_id: 'd', genie_space_id: 'g',
  lakebase_project_id: 'lb', updated_at: '2026-11-12T04:00:00Z', asset_status: status });

test('REQ-427: a released or deleted Lakebase shows No, like every other asset', () => {
  assert.equal(assetFlagsOf([built({})]).lakebase, true);
  assert.equal(assetFlagsOf([built({ lakebase: { state: 'released' } })]).lakebase, false);
  assert.equal(assetFlagsOf([built({ lakebase: { state: 'deleted' } })]).lakebase, false);
});
