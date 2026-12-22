const test = require('node:test');
const assert = require('node:assert/strict');
const { currencyRates } = require('../lib/fxRates');

test('REQ-103 a lower-case base currency converts like the upper-case one', async () => {
  const up = await currencyRates({ base: 'EUR', codes: ['usd', 'GBP'], sourceUrl: '' });
  const low = await currencyRates({ base: 'eur', codes: ['usd', 'GBP'], sourceUrl: '' });
  assert.deepEqual(low.missing, []);
  assert.deepEqual(low.rates, up.rates);
  assert.equal(low.base, 'EUR');
});
