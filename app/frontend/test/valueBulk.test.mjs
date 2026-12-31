// REQ-441: the bulk runner. Fake worker with promises the test releases by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { VALUE_BULK_WORKERS, autoValueItems, needsAutoValue, failedReasons, isCalculated, runBulk, splitByValue, runProgress, valueWorker } from '../src/lib/valueBulk.js';

const { useCaseOf } = createRequire(import.meta.url)('../../backend/lib/valueTotals.js');

const tick = () => new Promise((r) => setImmediate(r));
const ids = (n) => Array.from({ length: n }, (_, i) => ({ id: `U${i + 1}` }));
function fake() {
  const open = new Map();
  const worker = (item) => new Promise((resolve, reject) => { open.set(item.id, { resolve, reject }); });
  const finish = async (id, yearly = { total: { unit: 'USD', amount: 100 } }) => { open.get(id).resolve({ yearly }); open.delete(id); await tick(); };
  const fail = async (id, message) => { open.get(id).reject(new Error(message)); open.delete(id); await tick(); };
  return { worker, open, finish, fail };
}
const countOf = (rows, state) => rows.filter((r) => r.state === state).length;

test('the pool is four workers', () => assert.equal(VALUE_BULK_WORKERS, 4));

test('10 items: exactly 4 working at start, never more than 4, the next starts when one ends', async () => {
  const f = fake();
  let latest = [];
  let peak = 0;
  const done = runBulk({ items: ids(10), worker: f.worker, onUpdate: (r) => { latest = r; peak = Math.max(peak, countOf(r, 'working')); } });
  await tick();
  assert.equal(countOf(latest, 'working'), 4);
  assert.equal(f.open.size, 4);
  await f.finish('U1');
  assert.equal(countOf(latest, 'working'), 4);
  assert.equal(latest[0].state, 'done');
  assert.equal(latest[4].state, 'working');
  for (let i = 2; i <= 10; i += 1) await f.finish(`U${i}`);
  const rows = await done;
  assert.equal(countOf(rows, 'done'), 10);
  assert.ok(peak <= 4, `peak ${peak}`);
});

test('one failure leaves the other 9 done', async () => {
  const f = fake();
  const done = runBulk({ items: ids(10), worker: f.worker });
  await tick();
  await f.fail('U2', 'the plan failed');
  for (const id of ['U1', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10']) await f.finish(id);
  const rows = await done;
  assert.equal(countOf(rows, 'done'), 9);
  assert.deepEqual(rows.find((r) => r.state === 'failed'), { id: 'U2', state: 'failed', message: 'the plan failed' });
});

test('FX-28: a 422 is skipped with the server message; a 500 stays failed', async () => {
  const msg = 'The table has no date column ...';
  const worker = (item) => Promise.reject(item.id === 'U1' ? Object.assign(new Error(msg), { status: 422 }) : Object.assign(new Error('down'), { status: 500 }));
  const rows = await runBulk({ items: ids(2), worker });
  assert.deepEqual(rows.find((r) => r.id === 'U1'), { id: 'U1', state: 'skipped', reason: msg });
  assert.deepEqual(rows.find((r) => r.id === 'U2'), { id: 'U2', state: 'failed', message: 'down' });
});

test('Stop after 2 done: the in-flight ones finish, the rest are stopped, nothing new starts', async () => {
  const f = fake();
  const ctl = new AbortController();
  let latest = [];
  const done = runBulk({ items: ids(10), worker: f.worker, signal: ctl.signal, onUpdate: (r) => { latest = r; } });
  await tick();
  await f.finish('U1');
  await f.finish('U2');
  assert.deepEqual([...f.open.keys()].sort(), ['U3', 'U4', 'U5', 'U6']);
  ctl.abort();
  await tick();
  assert.equal(countOf(latest, 'stopped'), 4);
  assert.equal(countOf(latest, 'working'), 4);
  for (const id of ['U3', 'U4', 'U5', 'U6']) await f.finish(id);
  const rows = await done;
  assert.equal(countOf(rows, 'done'), 6);
  assert.equal(countOf(rows, 'stopped'), 4);
  assert.equal(f.open.size, 0);
});

test('skipped items never reach the worker and do not take a slot', async () => {
  const f = fake();
  const items = [{ id: 'S1', skip: 'already calculated' }, ...ids(4), { id: 'S2', skip: 'no table to count' }];
  const done = runBulk({ items, worker: f.worker });
  await tick();
  assert.equal(f.open.size, 4);
  for (let i = 1; i <= 4; i += 1) await f.finish(`U${i}`);
  const rows = await done;
  assert.deepEqual(rows.filter((r) => r.state === 'skipped').map((r) => r.reason), ['already calculated', 'no table to count']);
});

// REQ-443: one copy of the save; the bulk worker and useCalculatedValues.run both use it.
test('saveAnswers PUTs the same route and body useCalculatedValues.run sent, and gives the reply back', async () => {
  const { saveAnswers, ANSWERS_ROUTE } = await import('../src/lib/calculatedValue.js');
  const calls = [];
  const reply = { version: 2, yearly: { total: { unit: 'USD', amount: 5 } } };
  const put = async (route, body) => { calls.push([route, body]); return reply; };
  const answers = { shape: 2, calculated: false };
  const got = await saveAnswers(put, { inspireDatabase: 'main.inspire', warehouseId: 'wh1', sessionId: 42 }, 'N01-U02', 'main.s.orders', answers);
  assert.equal(got, reply);
  assert.deepEqual(calls, [[ANSWERS_ROUTE, { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U02', table: 'main.s.orders', answers }]]);
  await assert.rejects(saveAnswers(async () => ({}), { inspireDatabase: 'd', warehouseId: 'w', sessionId: 1 }, 'U', 't', {}), /no value back/);
});

// REQ-593 C4 B4, REQ-594h: use cases with no saved value join the bulk queue on their own, with or without a table.
const ucs = (ids) => ids.map((id) => ({ id, table: `t_${id}`, name: id }));
const autoOf = (list, saved = {}) => autoValueItems(list, saved).map((i) => i.id);

test('C4: five freshly landed use cases with no saved value are all queued, a saved one is not', () => {
  assert.deepEqual(autoOf(ucs(['A', 'B', 'C', 'D', 'E'])), ['A', 'B', 'C', 'D', 'E']);
  assert.deepEqual(autoOf(ucs(['A', 'B', 'C']), { B: { yearly: { total: { amount: 1 } } } }), ['A', 'C']);
  assert.deepEqual(autoOf([{ id: 'X', table: '', name: 'X' }]), ['X'], 'a use case with no table is valued from defaults too');
});

test('RC6-G-01: a use case with no table makes no case-plan request and is skipped, not failed', async () => {
  const posts = [];
  const worker = valueWorker({ apiPostJson: async (...a) => { posts.push(a); return { plan: {} }; }, inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1, save: async () => ({}) });
  const rows = await runBulk({ items: [{ id: 'X', name: 'X', table: '' }], worker });
  assert.equal(posts.length, 0, 'no POST without a table');
  assert.equal(rows[0].state, 'skipped');
});

// RC11D-C2-02: the Review header tile counts "calculated" the way the value totals do (shape 2, a review that covers the amount, calculated).
test('isCalculated agrees with the value totals on provisional and reviewed saves', () => {
  const yearly = (calculated) => ({ calculated, total: { unit: 'USD', amount: 216000 } });
  const saves = [
    { yearly: yearly(true), answers: { calculated: true } },
    { yearly: yearly(true), answers: { shape: 2, calculated: true } },
    { yearly: yearly(true), answers: { shape: 2, plan: { review: { approved: true, amount: 999999 } } } },
    { yearly: yearly(true), answers: { shape: 2, plan: { review: { approved: true, amount: 216000 } } } },
    { yearly: yearly(false), answers: { shape: 2, calculated: false } },
  ];
  // T-VAL-05-a (RC11D-C1-02): a save stamps review.accepted_amount with its total, so a review of another amount still reads Reviewed.
  const stamped = { yearly: yearly(true), answers: { shape: 2, plan: { review: { approved: true, amount: 999999, accepted_amount: 216000 } } } };
  assert.equal(isCalculated(stamped), true);
  saves.push(stamped);
  for (const saved of saves) assert.equal(isCalculated(saved), useCaseOf({ id: 'N01-U01', saved }).status === 'calculated', JSON.stringify(saved));
  assert.equal(isCalculated(null), false);
});

// RC11D-A2e-01: a use case whose value the run could not make keeps the reason, so its row says why instead of a bare "Calculate value".
test('failedReasons: a failed or skipped row gives its reason by use case id; done and waiting rows give none', () => {
  const rows = [{ id: 'A', state: 'failed', message: 'Only the person who launched session 1 can save its values.' }, { id: 'B', state: 'skipped', reason: 'No table.' },
    { id: 'C', state: 'done' }, { id: 'D', state: 'waiting' }];
  assert.deepEqual(failedReasons(rows), { A: 'Only the person who launched session 1 can save its values.', B: 'No table.' });
});

// REQ-769: all values at once: the bar reads "n of N calculated" and the box adds up the finished values.
test('REQ-769: three use cases finishing with 100, 250, 400 read 1 of 3 / 100, 2 of 3 / 350, 3 of 3 / 750', async () => {
  const { worker, finish } = fake();
  let rows = [];
  const yearly = (amount) => ({ total: { unit: 'USD', amount } });
  const run = runBulk({ items: ids(3), worker, onUpdate: (r) => { rows = r; } });
  await tick();
  assert.equal(runProgress(rows).label, '0 of 3 calculated');
  await finish('U1', yearly(100));
  assert.equal(runProgress(rows).label, '1 of 3 calculated');
  assert.deepEqual(runProgress(rows).totals.map((t) => t.text), ['$100']);
  await finish('U2', yearly(250));
  assert.equal(runProgress(rows).label, '2 of 3 calculated');
  assert.deepEqual(runProgress(rows).totals.map((t) => t.text), ['$350']);
  await finish('U3', yearly(400));
  await run;
  assert.equal(runProgress(rows).label, '3 of 3 calculated');
  assert.deepEqual(runProgress(rows).totals.map((t) => t.text), ['$750']);
});

// REQ-441-status: a use case the server skips (422) is not counted in the bar's "n of N calculated".
test('runProgress: a server-skipped (422) row is left out of both done and total', async () => {
  let rows = [];
  const worker = async (it) => { if (it.id === 'U2') throw Object.assign(new Error('cannot estimate'), { status: 422 }); return { yearly: { total: { unit: 'USD', amount: 10 } } }; };
  await runBulk({ items: ids(3), worker, onUpdate: (r) => { rows = r; } });
  assert.equal(rows.find((r) => r.id === 'U2').state, 'skipped');
  assert.equal(runProgress(rows).label, '2 of 2 calculated');
  assert.deepEqual(runProgress(rows).totals.map((t) => t.text), ['$20']);
});

// REQ-784: the ticked use cases split by value for the Calculate value dialog.
test('splitByValue: calculated ones are "have", the rest "none"; a typed (manual) value counts as edited', () => {
  const ok = (extra = {}) => ({ yearly: { total: { unit: 'USD', amount: 1 }, calculated: true }, answers: { shape: 2, calculated: true, ...extra } });
  const ucs = ['A', 'B', 'C', 'D'].map((id) => ({ id, 'Use Case ID': id }));
  const saved = { A: ok(), B: ok({ manual: { amount: 1 } }), C: { yearly: { total: { unit: 'USD', amount: 1 } }, answers: { shape: 1 } } };
  const got = splitByValue(ucs, saved);
  assert.deepEqual([got.have.length, got.none.length, got.edited], [2, 2, 1]);
  assert.deepEqual(splitByValue(ucs, {}), { have: [], none: ucs, edited: 0 });
});

// RC7W-W3-10 (REQ-784): a bulk run of 2 saves each done item like the card's Calculate (review stamped with the saved total), and a reload counts both.
test('bulk run: each done item is saved with its review stamped, and a reload reads both as calculated', async () => {
  const plan = { model: 'm', drivers: [], review: { approved: true, amount: 100000, reason: 'ok' } };
  const puts = [];
  const post = async (route, body) => (route.endsWith('/preview') ? { yearly: { total: { unit: 'USD', amount: 25700 }, calculated: body.answers.calculated } } : { plan });
  const save = async (id, table, answers) => { puts.push({ id, answers }); return { yearly: { total: { unit: 'USD', amount: 25700 }, calculated: answers.calculated }, answers }; };
  const worker = valueWorker({ apiPostJson: post, inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1, save });
  const rows = await runBulk({ items: [{ id: 'A', table: 't' }, { id: 'B', table: 't' }], worker });
  assert.deepEqual(rows.map((r) => r.state), ['done', 'done']);
  assert.equal(puts.length, 2);
  for (const p of puts) assert.equal(p.answers.plan.review.accepted_amount, 25700, 'the same review stamp the card save sends');
  const reloaded = Object.fromEntries(puts.map((p) => [p.id, { yearly: { total: { unit: 'USD', amount: 25700 }, calculated: true }, answers: p.answers }]));
  assert.deepEqual(splitByValue([{ id: 'A', tracking_id: 'A' }, { id: 'B', tracking_id: 'B' }], reloaded).none, []);
});

// REQ-472 (fix472): every auto-calculated value carries the LLM review. A provisional estimate whose review failed (no model) and a value whose data changed
// (stale) join the queue again, so the same case-plan review runs on them; a reviewed value and a value a person typed or saved do not.
test('REQ-472: a provisional estimate with no model review and a stale value are queued again, a reviewed or person value is not', () => {
  const row = (answers, yearly = {}) => ({ yearly: { total: { unit: 'USD', amount: 200000 }, ...yearly }, answers: { shape: 2, ...answers } });
  const saved = {
    PROV: row({ origin: 'auto', plan: { review: { approved: false, model: null, reason: 'The AI reviewer gave no usable review.' } } }),
    STALE: row({ origin: 'auto', plan: { review: { approved: true, model: 'm' } } }, { stale: true }),
    DONE: row({ origin: 'auto', plan: { review: { approved: true, model: 'm' } } }),
    DENIED: row({ origin: 'auto', plan: { review: { approved: false, model: 'm', reason: 'too high' } } }),
    TYPED: row({ manual: { amount: 5 } }, { manual: { amount: 5 } }),
    PERSON: row({ origin: 'person', plan: { review: { approved: false, model: null } } }, { stale: true }),
  };
  assert.deepEqual(autoOf(ucs(Object.keys(saved)), saved), ['PROV', 'STALE'], 'the reviewer that said no is a review; a typed or person-saved value is never overwritten');
  assert.equal(needsAutoValue(saved.PROV), true);
  assert.equal(needsAutoValue(undefined), true);
});

test('REQ-472: a bulk save is marked auto, so a later stale or review-less read re-queues it and never a person-saved one', async () => {
  const puts = [];
  const post = async (route) => (route.endsWith('/preview') ? { yearly: { total: { unit: 'USD', amount: 25700 } } } : { plan: { model: 'm', drivers: [], review: { approved: false, model: null, reason: 'no usable review' } } });
  const save = async (id, table, answers) => { puts.push(answers); return { yearly: { total: { unit: 'USD', amount: 25700 } }, answers }; };
  await runBulk({ items: [{ id: 'A', table: 't' }], worker: valueWorker({ apiPostJson: post, inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1, save }) });
  assert.equal(puts[0].origin, 'auto');
  assert.deepEqual(autoOf(ucs(['A']), { A: { yearly: { total: { amount: 25700 } }, answers: puts[0] } }), ['A'], 'its review has no model: it is reviewed again');
});

test('REQ-449: a saved value with no origin mark is never re-queued, a discover value is (the value dialog open or close sends no PUT)', () => {
  const row = (answers) => ({ yearly: { total: { unit: 'USD', amount: 200000 }, stale: true }, answers: { shape: 2, ...answers } });
  assert.equal(needsAutoValue(row({ plan: { review: { approved: true, model: 'm' } } })), false);
  assert.equal(needsAutoValue(row({ origin: 'discover', plan: { review: { approved: true, model: 'm' } } })), true);
});

test('REQ-441a: use cases that join a running run share its four workers, never four more', async () => {
  let now = 0; let peak = 0; const held = [];
  const worker = () => { now += 1; peak = Math.max(peak, now); return new Promise((r) => held.push(() => { now -= 1; r(1); })); };
  const pool = { inFlight: 0, pumps: new Set() };
  const first = runBulk({ items: Array.from({ length: 6 }, (_, i) => ({ id: `a${i}` })), worker, pool });
  const joined = runBulk({ items: Array.from({ length: 6 }, (_, i) => ({ id: `b${i}` })), worker, pool });
  let settled = false;
  const all = Promise.all([first, joined]).then((r) => { settled = true; return r.flat(); });
  for (let i = 0; i < 40 && !settled; i += 1) { await tick(); held.splice(0).forEach((f) => f()); }
  const rows = await all;
  assert.equal(peak, VALUE_BULK_WORKERS);
  assert.equal(rows.filter((r) => r.state === 'done').length, 12);
});

test('ISSUE-VALUE-PROGRESS: a recalculation over valued use cases with every row waiting reads 0 of 3 done', () => {
  const rows = ['U1', 'U2', 'U3'].map((id) => ({ id, state: 'waiting' }));
  assert.equal(runProgress(rows).done, 0);
  assert.equal(runProgress(rows).label, '0 of 3 calculated');
});

test('ISSUE-VALUE-PROGRESS: a failed row with an old value counts as failed, not calculated', () => {
  const rows = [{ id: 'U1', state: 'failed', message: 'x' }, { id: 'U2', state: 'working' }, { id: 'U3', state: 'done', yearly: { total: { unit: 'USD', amount: 5 } } }];
  const p = runProgress(rows);
  assert.equal(p.done, 1);
  assert.equal(p.failed, 1);
});
