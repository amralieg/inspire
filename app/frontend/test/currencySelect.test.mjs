import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// REQ-783: the currency list (50 major first) and the search behind the combobox, without a browser.
const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'currency-select-'));
const outfile = path.join(dir, 'cur.cjs');
await build({
  stdin: {
    contents: [
      "export { MONEY_CURRENCY_CHOICES } from './src/lib/moneyDefaults.js';",
      "export { searchCurrencies, labelOf } from './src/components/CurrencySelect.jsx';",
      "export { CURRENCY_CODES } from '../agent/agent/app_shell/web/src/moneyRule.js';",
    ].join('\n'),
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const lib = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const MAJOR = 'USD EUR GBP JPY CNY AUD CAD CHF HKD SGD SEK KRW NOK NZD INR MXN TWD ZAR BRL DKK PLN THB ILS IDR CZK AED TRY HUF CLP SAR PHP MYR COP RUB RON PEN BHD BGN ARS QAR KWD OMR EGP NGN PKR VND BDT KZT MAD UAH'.split(' ');
const first = (q) => lib.searchCurrencies(q).map((o) => o.code);

test('C1: the first 50 choices are the major currencies, then every other ISO code sorted, no duplicates', () => {
  const c = lib.MONEY_CURRENCY_CHOICES;
  assert.equal(MAJOR.length, 50);
  assert.deepEqual(c.slice(0, 50), MAJOR);
  assert.equal(new Set(c).size, c.length);
  assert.ok(c.every((x) => lib.CURRENCY_CODES.has(x)));
  assert.equal(c.length, lib.CURRENCY_CODES.size);
  const rest = c.slice(50);
  assert.deepEqual(rest, [...rest].sort());
});

test('C2: labels carry code, symbol and name from Intl; a code Intl does not know shows the code alone', () => {
  assert.equal(lib.labelOf('EUR'), 'EUR € Euro');
  assert.match(lib.labelOf('AED'), /^AED .*Dirham$/);
  assert.equal(lib.labelOf('JPY'), 'JPY ¥ Japanese Yen');
  assert.equal(lib.labelOf('XYZ'), 'XYZ');
});

test('C3: search by code, name or symbol, case-insensitive; EUR first for eur, euro and €', () => {
  for (const q of ['eur', 'EUR', 'euro', 'Euro', '€']) assert.equal(first(q)[0], 'EUR', q);
  assert.deepEqual(first('dirham').slice(0, 2), ['AED', 'MAD']);
  assert.equal(first('yen')[0], 'JPY');
  assert.equal(first('').length, lib.MONEY_CURRENCY_CHOICES.length);
  assert.deepEqual(first('zzzzqq'), []);
});
