import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, expectOn } from './dryRun.mjs';
import { spec } from '../walk634.mjs';
import { apiSql } from './apiSql.mjs';

test.after(closeBrowser);
const good = '<h1>Signals to decide</h1><p>Open the next record, review the figures, and decide what to do with each item in the list below today.</p><ul><li>a</li><li>b</li><li>c</li><li>d</li></ul><a href="#x">Work</a>';
const DASH = 'http://fixture.test/dashboardsv3/abc123/published';
const GENIE = 'http://fixture.test/genie/rooms/g1';

async function walk(s, html = good) {
  const calls = []; const opened = []; const lines = [];
  const api = async (path) => {
    calls.push(path);
    if (path.includes('/lakeview/dashboards/')) return { status: 200, j: { serialized_dashboard: JSON.stringify({ datasets: [{ displayName: 'd1', queryLines: ['select 1'] }] }) } };
    if (path.includes('/sql/statements')) return { status: 200, j: { status: { state: 'SUCCEEDED' }, result: { data_array: [[1]] } } };
    return { status: 200, j: { schedule: { quartz_cron_schedule: '0 0 * * * ?' } } };
  };
  const a = { genapp: 'https://x', dash: DASH, warehouse: 'w1', dashWait: 10, alert: 'a1', genie: GENIE, genieWait: 10, api, sql: apiSql(api) };
  const watched = { ...s, expect: (page, args) => { page.on('framenavigated', (f) => { if (f === page.mainFrame()) opened.push(f.url()); }); return s.expect(page, args); } };
  const log = console.log; console.log = (...x) => { lines.push(x.join(' ')); };
  let failures; try { failures = await expectOn(watched, html, a); } finally { console.log = log; }
  const rows = {
    R03: ['dash', calls.includes('/api/2.0/lakeview/dashboards/abc123') && calls.includes('/api/2.0/sql/statements')],
    R04: ['dash', opened.includes(DASH)],
    R05: ['genie', opened.includes(GENIE)],
    R06: ['alert', calls.includes('/api/2.0/sql/alerts/a1')],
  };
  const missing = Object.entries(rows).flatMap(([r, [k, open]]) => [...(open ? [] : [`${r} not opened`]), ...(lines.includes(`WALK ${r} ${k} PASS`) ? [] : [`${r} no PASS line`])]);
  return { failures, missing };
}

test('REQ-1441: walk634 opens the dashboard datasets, the dashboard page, the Genie space and the alert, and logs a PASS line for R03-R06', async () => {
  const { failures, missing } = await walk(spec);
  assert.deepEqual(failures, []);
  assert.deepEqual(missing, []);
});

test('REQ-1441 must-fail: a walk that skips the Genie space and the alert is caught as R05 and R06 not opened', async () => {
  const blind = { ...spec, expect: (page, a) => spec.expect(page, { ...a, genie: undefined, alert: undefined }) };
  const { missing } = await walk(blind);
  assert.deepEqual(missing, ['R05 not opened', 'R05 no PASS line', 'R06 not opened', 'R06 no PASS line']);
});

test('REQ-1441 must-fail: a broken App page leaves no PASS line for any row', async () => {
  const { failures, missing } = await walk(spec, '<p>Something went wrong</p>');
  assert.ok(failures.length > 0);
  assert.deepEqual(missing, ['R03 no PASS line', 'R04 no PASS line', 'R05 no PASS line', 'R06 no PASS line']);
});
