import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { defaultDocOptions } from '../../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { buildXlsx } from '../../src/lib/docgen/xlsxDoc.js';

const require = createRequire(import.meta.url);
const readXlsx = require('read-excel-file/node');
const JSZip = require('jszip');
const UCS = [
  { No: 'N01-U01', Name: 'Predict delay risk', Statement: 's', Solution: 'x', Subdomain: 'Ops', inspire_score: '9.1', domain: 'Ops' },
  { No: 'N02-U01', Name: 'Win back members', Statement: 's2', Solution: 'x', Subdomain: 'CRM', inspire_score: '8.0', domain: 'CRM' },
];
const build = async (currency) => {
  const values = { 'AI01-UC01': { amount: 120000, currency }, 'AI02-UC01': { amount: 50000, currency } };
  const model = buildDocModel({ businessName: 'A', useCases: UCS, values, options: defaultDocOptions('English') });
  model.consultant = { hours: 10, amount: 2500, currency, rate_per_hour: 250 };
  const buf = Buffer.from(await (await buildXlsx(model, ['id', 'name', 'value'])).arrayBuffer());
  const sheets = await readXlsx(buf);
  const zip = await JSZip.loadAsync(buf);
  const styles = await zip.file('xl/styles.xml').async('string');
  return { sheets, styles };
};
const headers = (sheets) => sheets.flatMap((s) => s.data.flat()).filter((v) => typeof v === 'string');

test('REQ-781: a run valued in EUR shows EUR in the Excel value headers and money format, never USD or $', async () => {
  const { sheets, styles } = await build('EUR');
  const text = headers(sheets);
  assert.ok(text.includes('Value (EUR)'), 'Summary top-10 header names the run currency');
  assert.ok(text.includes('Total value (EUR)'), 'By domain header names the run currency');
  assert.ok(!text.some((t) => /\(USD\)/.test(t)), 'no USD header on a EUR run');
  assert.ok(!/formatCode="&quot;\$&quot;/.test(styles), 'no dollar money format on a EUR run');
  assert.match(styles, /EUR/);
});

test('REQ-781: a USD run keeps the dollar format and USD headers', async () => {
  const { sheets, styles } = await build('USD');
  const text = headers(sheets);
  assert.ok(text.includes('Value (USD)') && text.includes('Total value (USD)'));
  assert.match(styles, /formatCode="&quot;\$&quot;/);
});
