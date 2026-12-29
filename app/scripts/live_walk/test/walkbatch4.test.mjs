import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEPS, unresolved, sameParams, effective, inspireTask, BUILT, amountShown, findDeep, pricingByDemand, RETRY, BUSY, norm } from '../walkbatch4.mjs';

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
