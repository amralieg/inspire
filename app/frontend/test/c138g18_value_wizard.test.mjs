// c138g18 value theme: pure pins for the rows already on dev (REQ-442 Calculate now body, REQ-552/780 tune option without an ROI box,
// REQ-782 adjustments rows, REQ-441a four workers). Each has a must-fail case (the wrong thing is refused) and a must-keep case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyOf, initialAnswers, adjustmentsFor } from '../src/lib/valueWizard.js';
import { runBulk } from '../src/lib/valueBulk.js';
import { TUNE_FROM_DATA_KEY, readTuneFromData, writeTuneFromData } from '../src/lib/tuneFromData.js';

const PLAN = {
  grouping: 'region',
  drivers: [
    { id: 'risk_avoided', on: true, asks: [
      { id: 'incidents_per_year', kind: 'count', source: 'data', metric: 'records' },
      { id: 'reduction_pct', kind: 'pct', source: 'estimate', default: 30 }] },
    { id: 'cost_cut', on: false, asks: [{ id: 'cut_pct', kind: 'pct', source: 'estimate', default: 12 }] },
  ],
};

const withStorage = (fn) => {
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  try { return fn(mem); } finally { delete globalThis.localStorage; }
};

test('REQ-442 Calculate now: the save is provisional (calculated false) and carries the plan defaults', () => {
  const sent = bodyOf(PLAN, initialAnswers(PLAN), false).answers;
  assert.equal(sent.calculated, false, 'Calculate now never claims a reviewed calculation');
  assert.deepEqual(sent.drivers.risk_avoided.inputs, { reduction_pct: 30 });
  assert.deepEqual(sent.drivers.cost_cut, { on: false, inputs: { cut_pct: 12 } }, 'an unticked kind stays off but keeps its default');
});

test('REQ-442 Calculate now: a number changed so far is the one sent; Accept and save is the only calculated true', () => {
  const a = initialAnswers(PLAN);
  a.drivers.risk_avoided.inputs.reduction_pct = 33;
  assert.equal(bodyOf(PLAN, a, false).answers.drivers.risk_avoided.inputs.reduction_pct, 33);
  assert.equal(bodyOf(PLAN, a, true).answers.calculated, true);
  assert.equal(initialAnswers(PLAN).calculated, false, 'a fresh answer set is never calculated');
});

test('REQ-552/780 tune from data: on by default, an untick persists, a blocked store keeps it on; no ROI field rides in the save', () => {
  withStorage((mem) => {
    assert.equal(readTuneFromData(), true);
    writeTuneFromData(false);
    assert.equal(mem.get(TUNE_FROM_DATA_KEY), 'false');
    assert.equal(readTuneFromData(), false);
    assert.equal(bodyOf(PLAN, initialAnswers(PLAN)).answers.tune_from_data, false, 'only the off choice is sent');
    writeTuneFromData(true);
    assert.equal('tune_from_data' in bodyOf(PLAN, initialAnswers(PLAN)).answers, false, 'on is the absent flag');
  });
  assert.equal(readTuneFromData(), true, 'no storage: stays on');
  const keys = Object.keys(bodyOf(PLAN, initialAnswers(PLAN)).answers);
  assert.deepEqual(keys.filter((k) => /roi/i.test(k)), [], 'REQ-780: no ROI answer');
});

test('REQ-782 adjustments: a hand-edited row is defaulted field by field, nameless rows keep their id, rows past 20 are dropped', () => {
  const rows = adjustmentsFor(PLAN, [{ name: 'Contract', how: 'amt', dir: 'down', value: 5000 }, { how: 'weird', dir: 'sideways', value: -3 }, null]);
  assert.deepEqual(rows.map((r) => [r.id, r.how, r.dir, r.value]), [['adj_1', 'amt', 'down', 5000], ['adj_2', 'pct', 'up', 0]]);
  assert.equal(adjustmentsFor(PLAN, Array.from({ length: 30 }, () => ({ name: 'x', value: 1 }))).length, 20);
  assert.deepEqual(adjustmentsFor(PLAN, 'nope'), []);
});

test('REQ-441a bulk: with no concurrency given eight use cases run four at a time, a failure never stops the rest, abort stops the waiting ones', async () => {
  let inFlight = 0;
  let peak = 0;
  const worker = async (item) => {
    inFlight += 1; peak = Math.max(peak, inFlight);
    await new Promise((r) => setTimeout(r, 5));
    inFlight -= 1;
    if (item.id === 'U3') throw Object.assign(new Error('boom'), { status: 500 });
    return { yearly: { total: { amount: 1, unit: 'USD' } } };
  };
  const items = Array.from({ length: 8 }, (_, i) => ({ id: `U${i}` }));
  const rows = await runBulk({ items, worker });
  assert.equal(peak, 4);
  assert.deepEqual(rows.map((r) => r.state), ['done', 'done', 'done', 'failed', 'done', 'done', 'done', 'done']);

  const ctl = new AbortController();
  const started = [];
  const slow = (item) => { started.push(item.id); if (started.length === 4) ctl.abort(); return new Promise((r) => setTimeout(() => r({ yearly: null }), 5)); };
  const stopped = await runBulk({ items, worker: slow, signal: ctl.signal });
  assert.equal(started.length, 4, 'nothing new starts after abort');
  assert.deepEqual(stopped.map((r) => r.state), ['done', 'done', 'done', 'done', 'stopped', 'stopped', 'stopped', 'stopped']);
});

test('REQ-780 no ROI card, runRoi export or ROI page wiring remains in the frontend source', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
  const hits = [];
  const walk = (d) => readdirSync(d).forEach((n) => {
    const p = join(d, n);
    if (statSync(p).isDirectory()) return walk(p);
    if (!/\.(jsx?|mjs)$/.test(n)) return;
    const s = readFileSync(p, 'utf8');
    if (/\brunRoi\b|\bRoiCard\b|data-run-roi|Expected ROI/.test(s)) hits.push(p.slice(root.length));
  });
  walk(root);
  assert.deepEqual(hits, []);
});
