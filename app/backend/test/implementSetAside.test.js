const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

// F23: a page the App set aside needs its use case built again, so a plan for it is never empty and it refreshes the App.
const SPEC = {
  use_case_id: 'N01-U01',
  use_case_name: 'Predict churn',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.n01_u01_out' },
  outputs: { app: true, app_name: 'churn-desk', inspire_url: 'https://inspire.example.com' },
};
const row = I.parseImplementRow({
  session_id: '42', use_case_id: 'N01-U01', spec_version: '1', status: 'ready', spec_json: JSON.stringify(I.validateImplementSpec(SPEC).spec), notebook_path: '/W/impl/N01-U01',
  app_name: 'churn-desk', asset_status: JSON.stringify({ app: { state: 'ready' } }),
});
const again = () => ({ ...I.validateImplementSpec(SPEC).spec, based_on_version: 1 });

test('a set-aside page makes an unchanged rebuild refresh the App instead of nothing', () => {
  const plain = I.planSubmission([row], again());
  assert.equal(plain.unchanged, true, 'a working page with nothing changed has nothing to build');
  const aside = I.planSubmission([row], again(), null, { pageSetAside: true });
  assert.equal(aside.unchanged, false);
  assert.deepEqual(aside.summary.refresh, ['app']);
  assert.ok(aside.spec.retry_outputs.includes('app'));
});
