import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, alertIdOf } from '../walknew2.mjs';

const ROWS = ['REQ-1408', 'REQ-1441', 'REQ-147', 'REQ-1478', 'REQ-1482', 'REQ-1483', 'REQ-1485', 'REQ-1533', 'REQ-1558', 'REQ-1571', 'REQ-1572', 'REQ-1573', 'REQ-1589', 'REQ-1591'];

test('walknew2 enumerates one step per row id', () => {
  assert.deepEqual(STEPS.map((s) => s.req).sort(), [...ROWS].sort());
  for (const s of STEPS) assert.equal(typeof s.fn, 'function');
});

test('walknew2 run-based rows are BLOCKED, never PASS, without their run id', async () => {
  for (const req of ['REQ-147', 'REQ-1482', 'REQ-1483', 'REQ-1485', 'REQ-1573']) {
    const r = await STEPS.find((s) => s.req === req).fn({ page: null });
    assert.equal(r.ok, false, req);
    assert.match(r.evidence, /^BLOCKED: /, req);
  }
});

test('walknew2 reads an alert id from an alert link', () => {
  assert.equal(alertIdOf('https://h/sql/alerts/0123abcd-4567-89ab-cdef-0123456789ab?o=1'), '0123abcd-4567-89ab-cdef-0123456789ab');
  assert.equal(alertIdOf(''), '');
});

const W = await import('../walknew2.mjs');
const good = (fn, f) => assert.deepEqual(fn(f), []);
const bad = (fn, f, why) => assert.ok(fn(f).length > 0, why);

test('REQ-1408: published or named page problem passes; missing panels, defect text, vague reason fail', () => {
  const f = { review: 'ok', dash: 1, alert: 1, published: true, reason: '' };
  good(W.judge1408, f); good(W.judge1408, { ...f, published: false, reason: 'App not published: the dashboard page shows a blank chart and a missing route in the build' });
  bad(W.judge1408, { ...f, review: 'NaN' }, 'defect text'); bad(W.judge1408, { ...f, alert: 0 }, 'no alert panel');
  bad(W.judge1408, { ...f, published: false, reason: 'App not published' }, 'vague reason');
});

test('REQ-1441: all three links required', () => {
  good(W.judge1441Links, { dash: 'd', genie: 'g', alert: 'a' });
  for (const k of ['dash', 'genie', 'alert']) bad(W.judge1441Links, { dash: 'd', genie: 'g', alert: 'a', [k]: '' }, k);
});

test('REQ-147: chart values come from the App data, axis ticks and ids do not count', () => {
  const charts = W.chartNumbers([{ charts: { by_age: { rows: [{ x: '2024', y0: 0, y1: 0 }, { x: '2025', y0: 0 }] } } }]);
  assert.deepEqual(charts, [0, 0, 0]);
  assert.deepEqual(W.chartNumbers([{ charts: { c: { rows: [{ x: 1, y0: 4, y1: 'n' }] } } }, {}]), [4]);
  const f = { status: 200, resultState: 'SUCCESS', state: 'TERMINATED/SUCCESS', url: 'https://app', text: 'KPIs', charts: [0, 5] };
  good(W.judge147, f);
  bad(W.judge147, { ...f, charts }, 'all-zero chart with year labels'); bad(W.judge147, { ...f, charts: [] }, 'no chart data');
  bad(W.judge147, { ...f, resultState: 'FAILED' }, 'job failed'); bad(W.judge147, { ...f, url: '' }, 'not published');
});

test('REQ-1478: required message, no run request, typed input kept', () => {
  const f = { hasInput: true, shown: 'Business Name is required', body: '', posts: [], kept: 'Walk Row 1478', after: '' };
  good(W.judge1478, f);
  bad(W.judge1478, { ...f, posts: ['/api/run'] }, 'run sent'); bad(W.judge1478, { ...f, shown: '' }, 'no message');
  bad(W.judge1478, { ...f, kept: '' }, 'input lost'); bad(W.judge1478, { ...f, after: 'Business Name is required' }, 'message stays'); bad(W.judge1478, { ...f, hasInput: false }, 'no input');
});

test('REQ-1482: explicit group_by must reach the build; a rejection or an echo in a failed run fails', () => {
  const f = { status: 200, text: 'ok', state: 'TERMINATED/SUCCESS', resultState: 'SUCCESS', message: '', groupBy: 'customer_name' };
  good(W.judge1482, f);
  good(W.judge1482, { ...f, resultState: 'FAILED', message: 'The grouping customer does not match this use case, pick another grouping' });
  bad(W.judge1482, { ...f, resultState: 'FAILED', text: 'params group_by customer_name', message: 'Traceback group_by' }, 'failed build echoing group_by');
  bad(W.judge1482, { ...f, groupBy: 'all' }, 'user input did not win'); bad(W.judge1482, { ...f, groupBy: undefined }, 'no group_by param');
  bad(W.judge1482, { ...f, text: "group_by is 'customer_name'; this use case requires all" }, 'notebook rejection');
});

test('REQ-1483: float(None) TypeError or a failed run fails', () => {
  const f = { status: 200, text: 'fine', state: 'x/SUCCESS', resultState: 'SUCCESS' };
  good(W.judge1483, f); bad(W.judge1483, { ...f, text: 'TypeError: float() argument must be ... float(None)' }, 'TypeError'); bad(W.judge1483, { ...f, resultState: 'FAILED' }, 'failed');
});

test('REQ-1485: only a generated use case notebook run passes; the Discover job never does', () => {
  const f = { id: '9', discoverRun: '1', status: 200, tasks: [{ notebook_path: '/x/n01_u01_notebook' }], text: 'ok', state: 'x/SUCCESS', resultState: 'SUCCESS' };
  good(W.judge1485, f);
  bad(W.judge1485, { ...f, id: '1' }, 'same run as Discover'); bad(W.judge1485, { ...f, tasks: [{ notebook_path: '/x/inspire_discover' }] }, 'discover notebook');
  bad(W.judge1485, { ...f, tasks: [] }, 'no task'); bad(W.judge1485, { ...f, text: 'SyntaxError: f-string' }, 'syntax error'); bad(W.judge1485, { ...f, text: 'CANNOT_DETERMINE_TYPE' }, 'type');
});

test('REQ-1533: the session must belong to someone else, the case-plan must answer 200', () => {
  const f = { owner: 'a@x.com', me: 'b@x.com', seen: ['POST 200'], dialogs: 1, text: 'x'.repeat(80), alerts: 0 };
  good(W.judge1533, f);
  bad(W.judge1533, { ...f, owner: 'B@x.com' }, 'owned by the walk user'); bad(W.judge1533, { ...f, me: '' }, 'unknown walk user');
  bad(W.judge1533, { ...f, seen: ['POST 403'] }, '403'); bad(W.judge1533, { ...f, dialogs: 0 }, 'no dialog'); good(W.judge1533, { ...f, seen: [], planShown: true }); bad(W.judge1533, { ...f, seen: [], planShown: false }, 'no plan'); bad(W.judge1533, { ...f, openError: 'Next stayed disabled' }, 'flow stopped'); bad(W.judge1533, { ...f, alerts: 1 }, 'error alert');
});

test('REQ-1558: deep value named, steps written, no gap over 5 minutes, Monitor names it', () => {
  const at = (m, name = 'Other') => ({ step_name: name, last_updated: new Date(Date.UTC(2026, 0, 1, 0, m)).toISOString() });
  const f = { rows: [at(0), at(1, 'Valuing the Shortlisted Use Cases'), at(3)], monitor: 'Valuing the Shortlisted Use Cases' };
  good(W.judge1558, f);
  bad(W.judge1558, { ...f, rows: [at(0), at(1, 'Valuing the Shortlisted Use Cases'), at(9)] }, 'gap'); bad(W.judge1558, { ...f, rows: [at(0), at(3)] }, 'no deep value');
  bad(W.judge1558, { ...f, rows: [at(0), at(1, 'Deep Value')] }, 'single step'); bad(W.judge1558, { ...f, monitor: '' }, 'monitor');
});

test('REQ-1571: identical numeric totals pass; non-numeric text or a changed total fails', () => {
  good(W.judge1571, ['$1.2M', '$1.2M', '$1.2M', '$1.2M']);
  bad(W.judge1571, ['AI: working', 'AI: working', 'AI: working', 'AI: working'], 'same non-numeric text');
  bad(W.judge1571, ['$1.2M', '$1.2M', '$1.3M', '$1.2M'], 'changed'); bad(W.judge1571, ['$1.2M', '', '$1.2M', '$1.2M'], 'missing');
});

test('REQ-1572: a Reviewed label fails, Not reviewed and counts do not', () => {
  good(W.judge1572, { text: 'Value $900K Not reviewed. 0 reviewed calculations. Unreviewed' });
  bad(W.judge1572, { text: 'Value $900K Reviewed' }, 'REVIEWED label'); bad(W.judge1572, { text: '' }, 'no wizard');
});

test('REQ-1573: needs an rc.8 upgrade log, a moved build, a started Discover with its notebook', () => {
  const f = { upgradeLog: 'Upgrading from rc.8 to rc.12', build: '{"tag":"rc.12"}', status: 200, text: 'ok', tasks: [{ notebook_path: '/n/inspire_discover' }], lifecycle: 'RUNNING', state: 'RUNNING/' };
  good(W.judge1573, f);
  bad(W.judge1573, { ...f, upgradeLog: 'fresh install rc.12' }, 'not an upgrade'); bad(W.judge1573, { ...f, build: '{"tag":"rc.8"}' }, 'still rc.8');
  bad(W.judge1573, { ...f, text: 'ENOENT inspire_discover.ipynb' }, 'ENOENT'); bad(W.judge1573, { ...f, tasks: [] }, 'no task'); bad(W.judge1573, { ...f, lifecycle: 'INTERNAL_ERROR' }, 'errored');
});

test('REQ-1589: 200 JSON with a run id passes; non-200, non-JSON, parse error text, no run id fail', () => {
  const f = { seen: [{ status: 200, json: { run_id: '5' } }], started: { run_id: '5' }, text: 'Run started' };
  good(W.judge1589, f);
  bad(W.judge1589, { ...f, seen: [] }, 'never sent'); bad(W.judge1589, { ...f, seen: [{ status: 500, json: {} }] }, '500');
  bad(W.judge1589, { ...f, seen: [{ status: 200, json: null }] }, 'not json'); bad(W.judge1589, { ...f, text: 'Unexpected token <' }, 'parse error'); bad(W.judge1589, { ...f, started: {} }, 'no run id');
});

test('REQ-1589: a 202 start counts as its followed launch answer: resolved 200 passes, unresolved or failed fails', () => {
  const f = { text: '', started: { run_id: '7' } };
  const run = (seen, launches) => W.judge1589({ ...f, seen: W.finalStarts(seen, launches) });
  const slow = [{ status: 202, json: { launch_id: 'L1' }, launch: 'L1' }];
  assert.deepEqual(run(slow, { L1: { status: 200, json: { run_id: '7' } } }), []);
  assert.ok(run(slow, {}).length > 0, 'an unresolved 202 must fail');
  assert.ok(run(slow, { L1: { status: 500, json: {} } }).length > 0, 'a failed launch must fail');
});

test('REQ-1591: a non-manager launcher reads the run and may cancel it; managers, 403s, refusals fail', () => {
  const f = { id: '5', manager: false, run: 200, out: 200, cancel: { allowed: true }, monitor: 'Run 5', controls: 2 };
  good(W.judge1591, f);
  bad(W.judge1591, { ...f, manager: true }, 'walk user is a manager'); bad(W.judge1591, { ...f, manager: null }, 'manager unknown');
  bad(W.judge1591, { ...f, run: 403 }, 'run 403'); bad(W.judge1591, { ...f, out: 403 }, 'output 403'); bad(W.judge1591, { ...f, cancel: { allowed: false } }, 'cancel refused');
  bad(W.judge1591, { ...f, monitor: 'This run is not recorded' }, 'unrecorded'); bad(W.judge1591, { ...f, controls: 0 }, 'no controls');
});

test('walknew2 BLOCKED, never PASS, without the inputs that prove the row', async () => {
  for (const req of ['REQ-1485', 'REQ-1573']) assert.match((await STEPS.find((s) => s.req === req).fn({ page: null })).evidence, /^BLOCKED: /, req);
});

test('REQ-1558: the walk reads the newest finished session that has a deep value row, never the first session', async () => {
  const { firstSessionWith } = await import('../walk432.mjs');
  const rows = { 9: [{ step_name: 'Other' }], 8: [{ step_name: 'go/inspire is working on valuing the shortlisted use cases' }], 7: [{ step_name: 'Deep Value' }] };
  assert.equal(await firstSessionWith(['9', '8', '7'], async (sid) => W.hasDeepValueRow(rows[sid])), '8');
  assert.equal(await firstSessionWith(['9'], async (sid) => W.hasDeepValueRow(rows[sid])), '');
});

test('REQ-1572: the use case picker reads the full row attribute data-use-case-id', async () => {
  const B = await import('../batchlib.mjs');
  assert.match(B.UC_ROW, /data-use-case-id/);
  assert.equal(B.ucIdOf(['', 'AI026UC001']), 'AI026UC001');
  assert.match(B.ucRowOf('AI026UC001'), /data-use-case-id="AI026UC001"/);
});
