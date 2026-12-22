const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const spec = (money, at) => ({ spec: JSON.stringify({ money }), updated_at: at });
const fakeRates = (calls) => async ({ base, codes }) => {
  calls.push({ base, codes });
  return { base, rates: Object.fromEntries(codes.filter((c) => c !== base).map((c) => [c, c === 'USD' ? 3.6725 : 4])), offline: false, message: '' };
};

test('the unified total is in the currency the user chose, not the largest one', async () => {
  const calls = [];
  const value = { totals: [{ currency: 'USD', amount: 900 }, { currency: 'EUR', amount: 100 }] };
  const rows = [spec({ currency: 'convert', base: 'SAR' }, '2026-11-01'), spec({ currency: 'convert', base: 'AED', rates: { USD: 3.7 } }, '2026-11-11')];
  const out = await VT.withRates(value, rows, fakeRates(calls));
  assert.equal(calls[0].base, 'AED');
  assert.equal(out.currency, 'AED');
  assert.equal(out.rates.USD, 3.7, 'the rate the user typed wins');
  assert.equal(out.rates.EUR, 4);
  assert.equal(out.rates_source, 'typed');
});

test('one currency other than the chosen one is still converted', async () => {
  const calls = [];
  const out = await VT.withRates({ totals: [{ currency: 'USD', amount: 50 }] }, [spec({ currency: 'convert', base: 'AED' }, '2026-11-11')], fakeRates(calls));
  assert.equal(out.currency, 'AED');
  assert.equal(out.rates.USD, 3.6725);
  assert.equal(out.rates_source, 'today');
});

test('no choice and one currency: the value is left as it is', async () => {
  const calls = [];
  const value = { totals: [{ currency: 'USD', amount: 50 }] };
  assert.equal(await VT.withRates(value, [], fakeRates(calls)), value);
  assert.equal(calls.length, 0);
});
