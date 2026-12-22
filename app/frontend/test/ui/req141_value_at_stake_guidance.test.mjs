import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req141-'));
const outfile = path.join(dir, 'editor.cjs');
await build({
  stdin: {
    contents: [
      "export { createElement } from 'react';",
      "export { renderToStaticMarkup } from 'react-dom/server';",
      "export { MoneyRuleEditor } from './src/components/MoneyRuleEditor.jsx';",
    ].join('\n'),
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const lib = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const SAMPLE = { amount: 'total_amount', currency: 'currency_code', status: 'status', statuses: ['open', 'closed', 'paid'] };
const COLUMNS = ['total_amount', 'currency_code', 'status', 'quantity'];
const render = (props) => lib.renderToStaticMarkup(lib.createElement(lib.MoneyRuleEditor, { columns: COLUMNS, sample: SAMPLE, api: {}, ...props }));
const details = (html) => (html.match(/data-money-details="[^"]*">([\s\S]*?)<\/div>/) || [])[1] || '';
const datalist = (html, id) => [...((html.match(new RegExp(`<datalist id="${id}">([\\s\\S]*?)</datalist>`)) || [])[1] || '').matchAll(/value="([^"]*)"/g)].map((m) => m[1]);

test('REQ-141 the status column box is an editable dropdown of the table columns', () => {
  const html = render({ part: 'window', value: { currency: 'per_currency', statuses: ['closed'], status_column: 'status' } });
  assert.match(html, /list="money-columns"[^>]*data-money-status-column/);
  assert.deepEqual(datalist(html, 'money-columns'), COLUMNS);
});

test('REQ-141 the statuses box is an editable dropdown of the statuses read from the table', () => {
  const html = render({ part: 'window', value: { currency: 'per_currency' } });
  assert.match(html, /list="money-status-choices"[^>]*data-money-statuses/);
  assert.deepEqual(datalist(html, 'money-status-choices'), ['open', 'closed', 'paid']);
  const rows = [{ status: 'open' }, { status: 'closed' }, { status: 'open' }, { status: null }];
  const fromRows = render({ part: 'window', value: { currency: 'per_currency' }, sample: { amount: 'total_amount', currency: '', status: 'status', rows } });
  assert.deepEqual(datalist(fromRows, 'money-status-choices'), ['open', 'closed']);
});

test('REQ-141 the details panel works the closed-periods pick through as a calculation', () => {
  const twelve = details(render({ part: 'window', value: { currency: 'per_currency', window: { periods: 12 } } }));
  assert.match(twelve, /data-money-window-calc=""[^>]*>Your pick: the last 12 closed periods are added up; the period still open is never counted\./);
  const all = details(render({ part: 'window', value: { currency: 'per_currency' } }));
  assert.match(all, /data-money-window-calc=""[^>]*>Your pick: every closed period is added up; the period still open is never counted\./);
});

test('REQ-141 the details panel works a conversion through with the typed rate', () => {
  const html = render({ part: 'currency', value: { currency: 'convert', base: 'USD', rates: { EUR: 1.08 } } });
  assert.match(details(html), /data-money-currency-calc=""[^>]*>Calculation: 1,000 EUR × 1\.08 = 1,080 USD\./);
  const separate = details(render({ part: 'currency', value: { currency: 'per_currency' } }));
  assert.match(separate, /data-money-currency-calc=""[^>]*>Calculation: 1,000 EUR and 500 USD stay two totals; they are never added together\./);
});

test('REQ-141 the rate column and currency column boxes are editable dropdowns of the table columns, on the currency step alone', () => {
  const html = render({ part: 'currency', value: { currency: 'convert', base: 'USD', rate_column: 'quantity', currency_column: 'currency_code' } });
  for (const box of ['data-money-rate-column', 'data-money-rate-currency-column']) {
    const tag = (html.match(new RegExp(`<(input|select)[^>]*${box}[^>]*>`)) || [])[0] || '';
    assert.match(tag, /^<input[^>]*list="money-columns"/, `${box} is typed or picked from the columns: ${tag}`);
  }
  assert.match(html, /<input[^>]*data-money-rate-column[^>]*value="quantity"/);
  assert.deepEqual(datalist(html, 'money-columns'), COLUMNS);
});

test('REQ-141 a currency step with no rate column keeps every currency box editable and shows no column boxes', () => {
  const html = render({ part: 'currency', value: { currency: 'per_currency' } });
  assert.doesNotMatch(html, /<select/);
  assert.doesNotMatch(html, /data-money-rate-column/);
});
