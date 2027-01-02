import test from 'node:test';
import assert from 'node:assert/strict';
import { verdict199, verdict329, isNewBuild, buildMark, groupBySetting, groupingMode, pickGrouping, useCaseTitle, findUseCase, verdict331, faultBody, builtPage , waitMs, groupingIdsAfterLoading, buildFailedFor, openFeaturesDialog } from '../mvp_build.mjs';
import { closePermission } from '../walklib.mjs';

const row = (dflt) => ({ asset_status: JSON.stringify({ settings: [{ name: 'group_by', source: 'widget', default: dflt }] }) });
test('verdict199 passes on the real Global shape: column grouping before, none after, build setting all', () => {
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting(row('all')) }).ok, true);
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting({ asset_status: { settings: [{ name: 'group_by', source: 'widget', default: '' }] } }) }).ok, true);
  assert.equal(verdict199({ before: ['payment method'], after: ['payment method'], setting: 'all' }).ok, false);
  assert.equal(verdict199({ before: [], after: [], setting: 'all' }).ok, false);
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting(row('payment_method')) }).ok, false);
  assert.equal(verdict199({ before: ['payment method'], after: [], setting: groupBySetting({}) }).ok, false);
  assert.equal(groupingMode('all, region'), 'mixed');
});
test('a new build is read from the build record, not from a visible Open MVP', () => {
  const before = buildMark({ latest: { spec_version: 3, implement_run_id: 11, status: 'ready' } });
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 3, implement_run_id: 11, status: 'ready' } })), false);
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 4, implement_run_id: 12, status: 'building' } })), false);
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 4, implement_run_id: 12, status: 'ready' } })), true);
  assert.equal(isNewBuild(before, buildMark({ latest: { spec_version: 3, implement_run_id: 13, status: 'ready_with_warnings' } })), true);
  assert.equal(isNewBuild(null, buildMark({ latest: { spec_version: 1, status: 'ready' } })), true);
  assert.equal(isNewBuild(null, buildMark({})), false);
});
test('verdict329 matches the exact label, not a substring', () => {
  assert.equal(verdict329(['plan tier'], 'plan_tier').ok, true);
  assert.equal(verdict329(['plan tier extra'], 'plan_tier').ok, false);
});
test('verdict329 takes a wizard pick or a missing setting and names why it fails', () => {
  assert.equal(verdict329(['plan tier'], '@picked:plan_tier').ok, true);
  assert.match(verdict329(['plan tier'], null).evidence, /no group_by setting/);
});
test('verdict329 accepts a real column whose name starts with all or global', () => {
  assert.equal(verdict329(['allocation'], 'allocation').ok, true);
  assert.equal(verdict329(['global region'], 'global_region').ok, true);
  assert.equal(verdict329([], 'allocation').ok, false);
});
test('verdict329 on a build made with all groups wants no group_by column in the built App', () => {
  assert.equal(verdict329([], 'all').ok, true);
  assert.equal(verdict329(['status'], 'all').ok, false);
});
test('the walk never picks a multi-column or recommended grouping', () => {
  assert.equal(pickGrouping([{ id: 'all' }, { id: 'region', rec: true }, { id: 'region,store' }], ''), undefined);
  assert.equal(pickGrouping([{ id: 'all' }, { id: 'region', rec: true }, { id: 'store' }], '').id, 'store');
  assert.equal(pickGrouping([{ id: 'region' }, { id: 'store' }], 'region').id, 'region');
});
test('the walk picks a use case title, never the Select all header', () => {
  assert.equal(useCaseTitle(['Select all', 'Select Churn risk by plan', 'Select Store demand']), 'Churn risk by plan');
  assert.equal(useCaseTitle(['Select all']), '');
  assert.equal(useCaseTitle(['Select all', 'Select Churn risk by plan', 'Select Store demand'], ['', 'Open MVP', 'Build MVP']), 'Store demand');
  const list = [{ id: 7, name: 'Churn risk', user_use_case_name: 'Churn risk by plan' }, { id: 9, use_case_name: 'Store demand' }];
  assert.equal(findUseCase(list, 'Churn risk by plan').id, 7);
  assert.equal(findUseCase(list, 'Store demand').id, 9);
  assert.equal(findUseCase(list, 'all'), undefined);
});
test('REQ-331 reads the repair round the Build page shows and what it fixed, and needs the grouping kept', () => {
  const page = 'Build\nBuilt on attempt 2 of 3. What go/inspire fixed: a query read too much, so Genie rewrites it to aggregate in SQL and read fewer rows\nOpen MVP';
  const v = verdict331(page, ['payment method'], 'payment_method');
  assert.equal(v.state, 'PROVEN');
  assert.match(v.evidence, /fixed "a query read too much/);
  assert.equal(verdict331(page, ['all'], 'payment_method').state, 'FAIL');
  assert.equal(verdict331('Build\nBuilt on attempt 1 of 3\nOpen MVP', ['payment method'], 'payment_method').state, 'NOT-TRIGGERED');
});

test('REQ-331: --fault adds test_fault: true to the posted build spec and keeps the rest', () => {
  const sent = JSON.parse(faultBody(JSON.stringify({ session_id: '7', spec: { use_case_id: 'N01-U01' } })));
  assert.deepEqual(sent, { session_id: '7', spec: { use_case_id: 'N01-U01', test_fault: true } });
});

import { finishedSessions, useCaseList, firstUseCase } from '../walk432.mjs';
test('finishedSessions keeps only finished runs, newest first, capped; the session list carries no use case count', () => {
  const body = { sessions: [{ session_id: '3', processing_status: 'running' }, { session_id: '2', processing_status: 'Done' }, { id: '1', processing_status: 'done' }, { processing_status: 'done' }] };
  assert.deepEqual(finishedSessions(body), ['2', '1']);
  assert.deepEqual(finishedSessions(body, 1), ['2']);
  assert.deepEqual(finishedSessions([{ session_id: '9' }]), []);
  assert.deepEqual(useCaseList({ usecases: [{ id: 1 }] }), [{ id: 1 }]);
  assert.deepEqual(useCaseList(null), []);
});

test('REQ-329: the built App filters are read for the page of the walked use case, else its first page', () => {
  const app = { pages: [{ id: 'p1', use_case_id: 'AI1UC001' }, { id: 'ai083uc007', use_case_id: 'AI083UC007' }] };
  assert.equal(builtPage(app, 'AI083UC007'), 'ai083uc007');
  assert.equal(builtPage(app, 'AI9UC009'), 'p1');
  assert.equal(builtPage(null, 'AI083UC007'), '');
});
test('REQ-288 walks open the built App page listed by /api/app, not a fixed use case route', async () => {
  const fs = await import('node:fs');
  const dir = new URL('../', import.meta.url);
  const fixed = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && /#\/ai\d+uc\d+/i.test(fs.readFileSync(new URL(f, dir), 'utf8')));
  assert.deepEqual(fixed, []);
  const src = fs.readFileSync(new URL('../mvpwalk288.mjs', import.meta.url), 'utf8');
  assert.match(src, /appPage\(context/);
  assert.match(src, /ackMvpNotice\(page\)/);
});

test('REQ-214: the walk takes the first use case the App lists for the session', () => {
  assert.deepEqual(firstUseCase([{ name: 'x' }, { id: 'AI1UC001', name: 'Detect' }]).id, 'AI1UC001');
  assert.deepEqual(firstUseCase([]), { id: '', title: '' });
});
test('the build wait covers the 46-minute MVP build seen on serverless and a --wait-min still wins', () => {
  assert.ok(waitMs({}) >= 46 * 60000);
  assert.equal(waitMs({ 'wait-min': '30' }), 30 * 60000);
});
test('closePermission closes the Permission Required dialog that hides the wizard build button', async () => {
  let open = 1; const clicks = [];
  const page = { waitForTimeout: async () => {}, locator: (sel) => ({ count: async () => (sel === '[data-permission-dialog]' ? open : 0), last: () => ({ getByRole: (role, o) => ({ first: () => ({ click: async () => { clicks.push([role, String(o.name)]); open -= 1; } }) }) }) }) };
  assert.equal(await closePermission(page), 1);
  assert.deepEqual(clicks, [['button', '/^close/i']]);
  assert.equal(await closePermission(page), 0);
});
test('the rebuild phase closes the Permission Required dialog before it opens Add or change features', async () => {
  let open = 1; const events = [];
  const dlgLoc = { count: async () => open, last: () => ({ getByRole: () => ({ first: () => ({ click: async () => { open = 0; events.push('close'); } }) }) }), waitFor: async () => {} };
  const page = { waitForTimeout: async () => {}, getByRole: () => ({ first: () => ({ click: async () => { if (open) throw new Error('permission dialog intercepts pointer events'); events.push('features'); } }) }), locator: (sel) => (sel === '[data-permission-dialog]' ? dlgLoc : { waitFor: async () => {} }) };
  await openFeaturesDialog(page);
  assert.deepEqual(events, ['close', 'features']);
});

import { buildStarter } from '../mvp_build.mjs';
test('REQ-199: a use case that already has an MVP offers only Open MVP, so the walk starts its build from the detail pane', () => {
  assert.equal(buildStarter(['Open MVP', 'Strategy Docs', 'More']), 'detail');
  assert.equal(buildStarter(['Build MVP', 'Strategy Docs']), 'row');
  assert.equal(buildStarter(['Rebuild MVP', 'Open MVP']), 'row');
  assert.equal(buildStarter([]), 'detail');
});
test('a failed build record is not final until it has stayed failed for the grace window', () => {
  const before = buildMark({ latest: { spec_version: 2, implement_run_id: 1, status: 'failed' } });
  const failed = buildMark({ latest: { spec_version: 3, implement_run_id: 2, status: 'failed' } });
  assert.equal(buildFailedFor(before, failed, 0, 60000), false);
  assert.equal(buildFailedFor(before, failed, 300000, 300000), true);
  assert.equal(buildFailedFor(before, buildMark({ latest: { spec_version: 3, implement_run_id: 2, status: 'building' } }), 999999, 300000), false);
  assert.equal(buildFailedFor(before, buildMark({ latest: { spec_version: 2, implement_run_id: 1, status: 'failed' } }), 999999, 300000), false);
});
function fakeDialog(loadingPolls) {
  let polls = 0;
  const loading = () => polls < loadingPolls;
  return {
    innerText: async () => { polls += 1; return '' },
    locator: (sel) => sel === '[data-scope-profile="loading"]'
      ? { count: async () => (loading() ? 1 : 0) }
      : { count: async () => 1, evaluateAll: async (fn) => fn((loading() ? ['all'] : ['all', 'channel']).map((id) => ({ dataset: { groupingChoice: id }, hasAttribute: () => false, querySelector: () => null }))) },
  };
}
test('the wizard grouping list is read only after the grouping profile finished loading', async () => {
  const slept = [];
  const ids = await groupingIdsAfterLoading(fakeDialog(3), async (ms) => { slept.push(ms); });
  assert.deepEqual(ids.map((x) => x.id), ['all', 'channel']);
  assert.ok(slept.length >= 2);
  assert.equal(pickGrouping(ids, 'channel').id, 'channel');
});
test('a grouping profile that never finishes loading stops after the cap and lists what the wizard shows', async () => {
  const ids = await groupingIdsAfterLoading(fakeDialog(999), async () => {}, 5);
  assert.deepEqual(ids.map((x) => x.id), ['all']);
});
