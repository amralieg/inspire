// FX-34b (REQ-078, REQ-096, REQ-451): the one run value also carries what was saved, the non-money kinds, and the number of MVPs it is from.
const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const measured = { verb: 'REDUCE COST', entries: [{ kind: 'money', unit: 'AED', amount: 9000 }] };
const ledger = {
  a: { at_stake: [{ kind: 'money', unit: 'AED', amount: 6000 }, { kind: 'time', unit: 'hours', amount: 80 }], saved: [{ kind: 'money', unit: 'AED', amount: 1000 }], measured: true },
  b: { at_stake: [{ kind: 'money', unit: 'AED', amount: 3000 }, { kind: 'time', unit: 'hours', amount: 40 }], saved: [{ kind: 'money', unit: 'AED', amount: 500 }], measured: true },
  c: { at_stake: [], saved: [], measured: false },
};
const run = () => VT.runOf({ ids: ['a', 'b', 'c'], saved: new Map(), estimates: {}, measured: { a: measured, b: measured }, noTable: new Set(), ledger });

test('the run value carries saved, the non-money kinds and the MVP count', () => {
  const v = VT.runValueOf(run().use_cases);
  assert.deepEqual(v.saved, [{ kind: 'money', unit: 'AED', amount: 1500 }]);
  assert.deepEqual(v.kinds, [{ kind: 'time', unit: 'hours', amount: 120 }]);
  assert.equal(v.n_mvps, 2);
});

test('a run with no measured MVP has none of them, and the old reply is unchanged', () => {
  const v = VT.runValueOf(VT.runOf({ ids: ['a'], saved: new Map(), estimates: {}, noTable: new Set() }).use_cases);
  assert.deepEqual([v.saved, v.kinds, v.n_mvps], [[], [], 0]);
  assert.deepEqual(VT.runValueOf({}).totals, []);
});

test('several runs merge to one value that adds saved, kinds and MVPs', () => {
  const one = run().use_cases;
  const v = VT.mergedRunValueOf([one, run().use_cases]);
  assert.deepEqual(v.saved, [{ kind: 'money', unit: 'AED', amount: 3000 }]);
  assert.deepEqual(v.kinds, [{ kind: 'time', unit: 'hours', amount: 240 }]);
  assert.equal(v.n_mvps, 4);
});

// REQ-103 (c19_fx): the server attaches the rates it used to the run value, from fxRates.js (today's, else saved averages); typed wins.
const mixedUse = { a: { status: 'calculated', currency: 'AED', amount: 1000, calculated: 1000, estimated: 0 }, b: { status: 'calculated', currency: 'USD', amount: 500, calculated: 500, estimated: 0 } };
const FXR = require('../lib/fxRates');
const bothRates = async (fetchImpl, sourceUrl) => {
  const v = VT.runValueOf(mixedUse);
  const fx = await FXR.currencyRates({ base: v.totals[0].currency, codes: v.totals.map((t) => t.currency), fetchImpl, sourceUrl });
  return { v, fx };
};
test('REQ-103: online, the run value carries today\'s rates and says so', async () => {
  const { v, fx } = await bothRates(async () => ({ ok: true, json: async () => ({ date: '2026-12-01', rates: { AED: 3.6725, USD: 1 } }) }), 'http://fx.test');
  const out = VT.withFx(v, fx);
  assert.equal(out.rates_source, 'today');
  assert.equal(out.currency, v.totals[0].currency);
  assert.deepEqual(out.rates, fx.rates);
});
test('REQ-103: a typed rate wins over today\'s for that code', async () => {
  const { v, fx } = await bothRates(async () => ({ ok: true, json: async () => ({ date: '2026-12-01', rates: { AED: 3.6725, USD: 1 } }) }), 'http://fx.test');
  const base = v.totals[0].currency;
  const other = v.totals.find((t) => t.currency !== base).currency;
  const out = VT.withFx(v, fx, { [other]: 9 });
  assert.equal(out.rates[other], 9);
  assert.equal(out.rates_source, 'typed');
});
test('REQ-103: offline, the rates are the saved averages', async () => {
  const { v, fx } = await bothRates(async () => { throw new Error('offline'); }, 'http://fx.test');
  const out = VT.withFx(v, fx);
  assert.equal(out.rates_source, 'average');
  assert.deepEqual(out.rates, fx.rates);
});
test('REQ-103: a code with no rate anywhere has no rate, so the per-currency sum stays', async () => {
  const v = VT.runValueOf({ ...mixedUse, c: { status: 'calculated', currency: 'ZZZ', amount: 5, calculated: 5, estimated: 0 } });
  const fx = await FXR.currencyRates({ base: v.totals[0].currency, codes: v.totals.map((t) => t.currency), fetchImpl: async () => { throw new Error('offline'); }, sourceUrl: 'http://fx.test' });
  assert.equal(VT.withFx(v, fx).rates.ZZZ, undefined);
});
