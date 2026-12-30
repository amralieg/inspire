import test from 'node:test'; import assert from 'node:assert/strict';
import { apiSql } from './apiSql.mjs';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec } from '../walk634.mjs';
const text = '<h1>Signals to decide</h1><p>Open the next record, review the figures, and decide what to do with each item in the list below today.</p>';
const rows = '<ul><li>a</li><li>b</li><li>c</li><li>d</li></ul>';
const good = `${text}${rows}<a href="#x">Work</a>`;
dryRunSuite(test, assert, spec, good, [
  ['the page is empty', '<p>hi</p>'], ['an error text is shown', good.replace('today', 'Traceback today')], ['it shows NaN values', good.replace('the figures', 'the NaN figures')],
  ['no records or charts show', `${text}<a href="#x">Work</a>`], ['it scrolls sideways', `${good}<div style="width:3000px;height:5px"></div>`], ['nothing to click', `${text}${rows}`],
  ['it shows an empty-state text', `${good}<p>No records yet</p>`],
], { genapp: 'https://x' });
// C93-GENAPP-ROWS0: a Genie-first App hides its rows until Screen is selected; the spec must switch (the rows exist only after Screen is clicked: fails without openScreen in expect).
const genieFirst = `${text}<button data-mode="screen" aria-pressed="false" onclick="document.getElementById('r').innerHTML='${rows}';this.setAttribute('aria-pressed','true')">Screen</button><div id="r"></div>`;
test('REQ-634: Genie-first App passes once the spec switches to Screen', async () => { assert.deepEqual(await expectOn(spec, genieFirst, { genapp: 'https://x' }), []); });

// Hidden rows are not data: a page whose only rows are display:none must fail (the old count included hidden nodes, so this passed on the parent).
test('REQ-634: rows hidden with no Screen switch fail', async () => { assert.ok((await expectOn(spec, `${text}<div style="display:none">${rows}</div><a href="#x">Work</a>`, { genapp: 'https://x' })).length > 0); });
// T-DASH-01, ALERT and Genie checks (restored from walk634_gen): the injected api stands in for the workspace.
const ds = (q) => JSON.stringify({ datasets: [{ displayName: 'd1', queryLines: [q] }] });
const mkApi = ({ dash = 200, state = 'SUCCEEDED', rowsN = 1, alert = 200, sched = { quartz_cron_schedule: '0 0 * * * ?' } } = {}) => async (path) => {
  if (path.includes('/lakeview/dashboards/')) return { status: dash, j: { serialized_dashboard: ds('select 1') } };
  if (path.includes('/sql/statements')) return { status: 200, j: { status: { state }, result: { data_array: Array(rowsN).fill([1]) } } };
  return { status: alert, j: { schedule: sched } };
};
const dashArgs = (api, extra = {}) => ({ genapp: 'https://x', dash: 'http://fixture.test/dashboardsv3/abc123/published', warehouse: 'w1', dashWait: 10, api, sql: apiSql(api), ...extra });
const withDash = async (html, a) => expectOn(spec, html, a);
test('REQ-634 T-DASH-01: healthy dashboard passes', async () => { assert.deepEqual(await withDash(good, dashArgs(mkApi())), []); });
test('REQ-634 T-DASH-01: a dataset returning no rows fails', async () => { assert.match((await withDash(good, dashArgs(mkApi({ rowsN: 0 }))))[0], /T-DASH-01: dataset "d1"/); });
test('REQ-634 T-DASH-01: a failing dataset fails', async () => { assert.match((await withDash(good, dashArgs(mkApi({ state: 'FAILED' }))))[0], /T-DASH-01: dataset "d1" FAILED/); });
test('REQ-634 T-DASH-01: an unreadable dashboard fails', async () => { assert.match((await withDash(good, dashArgs(mkApi({ dash: 404 }))))[0], /T-DASH-01: dashboard read http 404/); });
test('REQ-634 T-DASH-01: an error tile on the published page fails', async () => { assert.match((await withDash(`${good}<p>Unable to render</p>`, dashArgs(mkApi())))[0], /T-DASH-01: dashboard page shows error tile/); });
test('REQ-634 T-DASH-01: --dash without --warehouse fails, never silently passes', async () => { assert.match((await withDash(good, dashArgs(mkApi(), { warehouse: undefined })))[0], /--warehouse is required/); });
test('REQ-634 ALERT: an alert with a schedule passes', async () => { assert.deepEqual(await withDash(good, { genapp: 'https://x', alert: 'a1', api: mkApi() }), []); });
test('REQ-634 ALERT: an alert without a schedule fails', async () => { assert.deepEqual(await withDash(good, { genapp: 'https://x', alert: 'a1', api: mkApi({ sched: null }) }), ['ALERT: no schedule']); });
test('REQ-634 ALERT: a missing alert fails', async () => { assert.deepEqual(await withDash(good, { genapp: 'https://x', alert: 'a1', api: mkApi({ alert: 404 }) }), ['ALERT: read http 404']); });
test('REQ-634 GENIE: --genie opens the space page and passes when it has text', async () => { assert.deepEqual(await withDash(good, { genapp: 'https://x', genie: 'http://fixture.test/genie', genieWait: 10 }), []); });
test('REQ-634 GENIE: a space page with an error tile fails', async () => { assert.match((await withDash(`${good}<p>Unable to render</p>`, { genapp: 'https://x', genie: 'http://fixture.test/genie', genieWait: 10 }))[0], /GENIE: space page shows/); });
// REQ-1146: the probe binds each dataset parameter to its default (as the agent's own check does) so no ":filter_N" reaches the warehouse.
test('REQ-1146 T-DASH-01: a dataset with MULTI and RANGE parameters runs with every parameter bound to its default', async () => {
  const seen = [];
  const dash = JSON.stringify({ datasets: [{ displayName: 'p1', parameters: [
    { keyword: 'filter_0', complexType: 'RANGE' }, { keyword: 'filter_1', complexType: 'MULTI', defaultSelection: { values: { dataType: 'STRING', values: [{ value: "a'b" }] } } },
    { keyword: 'filter_2', complexType: 'MULTI', defaultSelection: { values: { dataType: 'STRING' } } }],
  queryLines: ['select 1 where (:filter_0 IS NULL OR :filter_0.min IS NULL) AND array_contains(:filter_1, 1) AND size(:filter_2) = 0'] }] });
  const api = async (path, init) => {
    if (path.includes('/lakeview/dashboards/')) return { status: 200, j: { serialized_dashboard: dash } };
    seen.push(JSON.parse(init.body).statement); return { status: 200, j: { status: { state: 'SUCCEEDED' }, result: { data_array: [[1]] } } };
  };
  assert.deepEqual(await withDash(good, dashArgs(api)), []);
  assert.equal(seen.length, 1); assert.doesNotMatch(seen[0], /:filter_/);
  assert.match(seen[0], /CAST\(array\('a''b'\) AS ARRAY<STRING>\)/); assert.match(seen[0], /CAST\(array\(\) AS ARRAY<STRING>\)/);
  assert.match(seen[0], /CAST\(NULL AS STRUCT<min: DATE, max: DATE>\)/); assert.match(seen[0], /CAST\(NULL AS DATE\) IS NULL/);
});
