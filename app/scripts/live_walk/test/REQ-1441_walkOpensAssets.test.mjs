import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, expectOn } from './dryRun.mjs';
import { spec } from '../walk634.mjs';
import { apiSql } from './apiSql.mjs';

const good = '<h1>Signals to decide</h1><p>Open the next record, review the figures, and decide what to do with each item in the list below today.</p><ul><li>a</li><li>b</li><li>c</li><li>d</li></ul><a href="#x">Work</a>';
const api = ({ dash = 200, alert = 200, sched = { quartz_cron_schedule: '0 0 * * * ?' } } = {}) => async (path) => {
  if (path.includes('/lakeview/dashboards/')) return { status: dash, j: { serialized_dashboard: JSON.stringify({ datasets: [{ displayName: 'd1', queryLines: ['select 1'] }] }) } };
  if (path.includes('/sql/statements')) return { status: 200, j: { status: { state: 'SUCCEEDED' }, result: { data_array: [[1]] } } };
  return { status: alert, j: { schedule: sched } };
};
const all = (a) => ({ genapp: 'https://x', dash: 'http://fixture.test/dashboardsv3/abc123/published', warehouse: 'w1', dashWait: 10, alert: 'a1', genie: 'http://fixture.test/genie', genieWait: 10, ...a, sql: a.api && apiSql(a.api) });
test.after(closeBrowser);
const kinds = (failures) => [...new Set(failures.map((f) => f.split(':')[0]))].sort();

test('REQ-1441: one walk opens the dashboard, the Genie space and the alert of a healthy generated App and passes', async () => {
  assert.deepEqual(await expectOn(spec, good, all({ api: api() })), []);
});

test('REQ-1441: one walk names a failure for each of the dashboard, the Genie space and the alert when all three are broken', async () => {
  const failures = await expectOn(spec, `${good}<p>Unable to render</p>`, all({ api: api({ dash: 404, alert: 404 }) }));
  assert.deepEqual(kinds(failures), ['ALERT', 'GENIE', 'T-DASH-01']);
});

test('REQ-1441 must-fail: a walk that never opens the Genie space or the alert is caught', async () => {
  const blind = { ...spec, expect: (page, a) => spec.expect(page, { ...a, genie: undefined, alert: undefined }) };
  const failures = await expectOn(blind, `${good}<p>Unable to render</p>`, all({ api: api({ dash: 404, alert: 404 }) }));
  assert.notDeepEqual(kinds(failures), ['ALERT', 'GENIE', 'T-DASH-01']);
});
