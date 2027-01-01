import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEPS, unresolved, sameParams, effective, inspireTask, BUILT, amountShown, findDeep, pricingByDemand, RETRY, BUSY, norm, ucNamesOf } from '../walkbatch4.mjs';

const ROWS = ['REQ-1592', 'REQ-1593', 'REQ-1594', 'REQ-1596', 'REQ-1597', 'REQ-1598', 'REQ-1601', 'REQ-247', 'REQ-251', 'REQ-326', 'REQ-327', 'REQ-332', 'REQ-346', 'REQ-374'];

test('NEWWALK-3: the batch enumerates a step for every row id exactly once', () => {
  assert.deepEqual(STEPS.map((s) => s.req).sort(), [...ROWS].sort());
  assert.ok(STEPS.every((s) => typeof s.fn === 'function'));
});

test('NEWWALK-3: a row without its prerequisite argument is FAIL BLOCKED, never a silent pass', async () => {
  for (const s of STEPS.filter((x) => x.req !== 'REQ-1597')) {
    const r = await s.fn({ page: null, vp: 'desktop' });
    assert.equal(r.ok, false, s.req);
    assert.match(r.evidence, /^BLOCKED/, s.req);
  }
});

test('REQ-1592/1594 helpers: unresolved templates and param drift are caught', () => {
  assert.deepEqual(unresolved({ a: '{{tasks.g.values.x}}', b: 'ok' }), ['a']);
  assert.deepEqual(unresolved({ a: 'x' }), []);
  assert.deepEqual(sameParams({ a: '1', '14_session_id': '1', inspire_params_ref: 'r' }, { a: '1', '14_session_id': '2' }), []);
  assert.deepEqual(sameParams({ a: '1', b: '2' }, { a: '1', b: '3' }), ['b']);
  assert.deepEqual(effective({ a: '1' }, { b: '2' }), { a: '1', b: '2' });
  assert.equal(inspireTask([{ key: 'generate_demo_data', params: {} }, { key: 'inspire_discovery', params: { '14_session_id': '9' } }]).key, 'inspire_discovery');
  assert.ok(BUILT.includes('ready'));
});

test('NEWWALK-3 rework: a currency code or symbol alone is not an amount', () => {
  assert.equal(amountShown('Currency EUR selected', 'EUR', '€'), false);
  assert.equal(amountShown('Total value € 1,200', 'EUR', '€'), true);
  assert.equal(amountShown('Total 1,200 EUR', 'EUR', '€'), true);
  assert.equal(amountShown('Total 1,200 EURO', 'EUR', ''), false);
});

test('NEWWALK-3 rework: job-launching steps run at one viewport', () => {
  for (const r of ['REQ-1597', 'REQ-1592', 'REQ-1594']) assert.deepEqual(STEPS.find((x) => x.req === r).vps, ['desktop'], r);
  assert.equal(STEPS.find((x) => x.req === 'REQ-1601').vps.length, 2);
});

test('NEWWALK-3 rework: the batch file has no comments', () => {
  const src = readFileSync(new URL('../walkbatch4.mjs', import.meta.url), 'utf8').split('\n');
  assert.deepEqual(src.filter((l) => /^\s*\/\//.test(l) || /\/\*/.test(l)), []);
});

test('NEWWALK-3 rework: busy and retry guards need real evidence', () => {
  assert.equal(BUSY.test('{"result":"ok","n":4291}'), false);
  assert.equal(BUSY.test('{"status":503}'), true);
  assert.equal(BUSY.test('Genie is busy right now'), true);
  assert.equal(RETRY.test('retrying after 503'), true);
  assert.equal(RETRY.test('all good'), false);
});

test('NEWWALK-3 rework: the pricing case is caught when reworded, a plain one is not', () => {
  assert.equal(pricingByDemand('Adjust Prices Dynamically with Demand Signals'), true);
  assert.equal(pricingByDemand('Forecast Demand by Store'), false);
  assert.equal(norm('A-b c!'), 'abc');
});

test('NEWWALK-3 rework: findDeep locates a nested k_max widget', () => {
  const o = { a: [{ widgets: [{ name: 'k_max', default: 5 }] }] };
  assert.equal(findDeep(o, (x) => x.name === 'k_max').default, 5);
  assert.equal(findDeep({ a: 1 }, (x) => x.name === 'k_max'), null);
});

test('NEWWALK-3 rework: rows that need a second run or a table are BLOCKED without it', async () => {
  for (const r of ['REQ-1601', 'REQ-374', 'REQ-1593', 'REQ-1596']) {
    const x = await STEPS.find((s) => s.req === r).fn({ page: null, vp: 'desktop' });
    assert.match(x.evidence, /^BLOCKED/, r);
  }
});

test('rv-nw5 REQ-1597: only a pay-per-token refusal with the agent reason proves Unity Gateway enforcement', async () => {
  const m = await import('../walkbatch4.mjs');
  assert.equal(m.PAY_PER_TOKEN_DISABLED, 'disabled for this workspace');
  assert.deepEqual(m.payPerTokenChat([{ name: 'databricks-x', task: 'llm/v1/chat' }, { name: 'mine', task: 'llm/v1/chat' }, { name: 'databricks-e', task: 'llm/v1/embeddings' }]), ['databricks-x']);
  assert.ok(m.enforcedRefusal(403, '{"message":"Pay-per-token is disabled for this workspace"}'));
  assert.ok(!m.enforcedRefusal(200, '{"choices":[]}'));
  assert.ok(!m.enforcedRefusal(403, 'PERMISSION_DENIED'));
});

test('rv-nw5 REQ-251: App-fit passes only when the published App serves the use case page and has not set it aside', async () => {
  const { appFit } = await import('../walkbatch4.mjs');
  assert.ok(!appFit({ pages: [] }, 'N01-U02').ok);
  assert.ok(!appFit({ pages: [{ id: 'p1', use_case_id: 'N09-U01' }] }, 'N01-U02').ok);
  assert.ok(!appFit({ pages: [{ id: 'p1', use_case_id: 'N01-U02', set_aside: 'k_max default a data value is not an allowed range' }] }, 'N01-U02').ok);
  assert.ok(appFit({ pages: [{ id: 'p1', use_case_id: 'N01_U02' }] }, 'N01-U02').ok);
});

test('rv-nw5 REQ-326: a retry counts only when a Genie last round was refused busy and that round ran again', async () => {
  const { busyRetries } = await import('../walkbatch4.mjs');
  const row = (at, round, message, status = 'started') => ({ last_updated: at, step_name: 'app', message, status, result_json: JSON.stringify({ phase: 'app', round }) });
  const last = busyRetries([row('1', 1, 'round 1'), row('2', 2, 'round 2'), row('3', 2, 'Databricks is busy, so app round 2 runs again in 20s'), row('4', 2, 'round 2'), row('5', 2, 'built', 'ended_success')]);
  assert.ok(last.some((h) => h.last && h.retried && h.ended === 'ended_success'));
  const early = busyRetries([row('1', 1, 'Databricks is busy, so app round 1 runs again in 20s'), row('2', 1, 'round 1'), row('3', 2, 'round 2')]);
  assert.ok(!early.some((h) => h.last));
  assert.deepEqual(busyRetries([row('1', 1, 'the error is retryable, attempt 2'), row('2', 1, 'REQUEST_LIMIT_EXCEEDED busy right now')]), []);
});

test('rv-nw5 REQ-332: the Agentic App is the recorded experience choice, not any "agentic" text', async () => {
  const { experienceOf } = await import('../walkbatch4.mjs');
  assert.equal(experienceOf({ spec_json: JSON.stringify({ outputs: { app_options: { experience: 'agentic' } } }) }), 'agentic');
  assert.equal(experienceOf({ spec_json: { outputs: { app_options: { experience: 'both' } } } }), 'both');
  assert.equal(experienceOf({ status_message: 'agentic page skipped', spec_json: { outputs: { app_purpose: 'an agentic helper' } } }), 'ui');
});

test('REQ-1601: a run'+"'"+'s use case names are read from results domains, a use case list or a top-level list', () => {
  assert.deepEqual(ucNamesOf({ results: { domains: [{ use_cases: [{ Name: 'A' }, { name: 'B' }] }, { use_cases: [{ use_case: 'C' }] }] } }), ['A', 'B', 'C']);
  assert.deepEqual(ucNamesOf({ usecases: [{ use_case: 'D' }] }), ['D']);
  assert.deepEqual(ucNamesOf([{ Name: 'E' }]), ['E']);
  assert.deepEqual(ucNamesOf({ results: {} }), []);
});
