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
      "export { runCurrencyOf, rememberRunCurrency, noteRunCurrencies } from './src/lib/runCurrency.js';",
      "export { makeApiFetch } from './src/lib/apiClient.js';",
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

// c36 (REQ-792): the top-50 list holds the currencies the brief names, every code has a label, and the searches people type find them.
test('C36-3: at least 50 distinct codes with the named majors, a label for each, and the searches dirham, riyal, yen, euro sign and aed', () => {
  const c = lib.MONEY_CURRENCY_CHOICES;
  assert.ok(new Set(c).size >= 50);
  for (const code of 'USD EUR GBP JPY CNY INR AED SAR QAR KWD BHD OMR EGP CHF CAD AUD NZD SGD HKD KRW BRL MXN ZAR TRY SEK NOK DKK PLN'.split(' ')) assert.ok(c.includes(code), code);
  for (const code of c) assert.ok(lib.labelOf(code).startsWith(code), code);
  assert.equal(first('dirham')[0], 'AED');
  assert.ok(first('riyal').includes('SAR') && first('riyal').includes('QAR'));
  assert.equal(first('yen')[0], 'JPY');
  assert.equal(first('\u20ac')[0], 'EUR');
  assert.equal(first('aed')[0], 'AED');
});

// REQ-UPG-01: the run currency is the one the run was started with; an old run falls back to the currency its value was saved in, then USD.
test('C36-6: runCurrencyOf prefers the run currency, then the saved value currency, then USD, and never throws without storage', () => {
  assert.equal(lib.runCurrencyOf('1', null), 'USD');
  assert.equal(lib.runCurrencyOf(undefined, { currency: 'EUR' }), 'EUR');
  const mem = new Map();
  globalThis.window = { localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) } };
  try {
    lib.rememberRunCurrency('7', 'AED');
    assert.equal(lib.runCurrencyOf('7', { currency: 'EUR' }), 'AED');
    assert.equal(lib.runCurrencyOf('8', { currency: 'EUR' }), 'EUR');
    assert.equal(lib.runCurrencyOf('8', {}), 'USD');
  } finally { delete globalThis.window; }
});

// C47-CUJ-B-BUG-17 (REQ-781, REQ-789): a fresh browser (empty localStorage) shows the currency the server recorded for the run.
test('C47-CUJ-B-BUG-17: runCurrencyOf takes the currency the server lists for the run over storage and the saved value', () => {
  const mem = new Map();
  globalThis.window = { localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) } };
  try {
    lib.noteRunCurrencies([{ session_id: 91, run_currency: 'AED' }, { session_id: 92 }]);
    assert.equal(lib.runCurrencyOf('91', { currency: 'USD' }), 'AED', 'empty storage, USD saved value: the run is AED');
    assert.equal(lib.runCurrencyOf('92', { currency: 'EUR' }), 'EUR', 'an older run with no server value keeps the fallback');
    mem.set('inspire_run_currency:93', 'SAR');
    assert.equal(lib.runCurrencyOf('93', null), 'SAR', 'storage still gives the first paint');
    lib.noteRunCurrencies([{ session_id: '93', run_currency: 'AED' }]);
    assert.equal(lib.runCurrencyOf('93', null), 'AED', 'the server value wins once the list arrives');
  } finally { delete globalThis.window; }
});

// C47-I38-BUG-21: any page that reads a run (the App's list, Monitor's single run) hands over its run_currency, so an old AED run opened
// without the Results list still saves and shows AED, not USD.
test('C47-I38-BUG-21: a run read through the api client teaches runCurrencyOf its currency on every page', async () => {
  const real = globalThis.fetch;
  const answers = { '/api/inspire/sessions': { sessions: [{ session_id: 71, run_currency: 'AED' }] }, '/api/inspire/session': { session: { session_id: 72, run_currency: 'SAR' } } };
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => answers[String(url).split('?')[0]] });
  try {
    const get = lib.makeApiFetch({});
    await get('/api/inspire/sessions?all=1');
    await get('/api/inspire/session?session_id=72');
    assert.equal(lib.runCurrencyOf('71', { currency: 'USD' }), 'AED');
    assert.equal(lib.runCurrencyOf('72', { currency: 'USD' }), 'SAR');
  } finally { globalThis.fetch = real; }
});
