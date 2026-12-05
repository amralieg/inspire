// REQ-782 (wz3): the "Your adjustments" step, rendered on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { moneyText } from '../../src/lib/valueWizard.js';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'wz3-'));
async function load(file, name) {
  const outfile = path.join(dir, 'b1.cjs');
  await build({
    stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ${name} } from '${file}';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
  });
  const b = createRequire(import.meta.url)(outfile);
  return (props) => b.renderToStaticMarkup(b.createElement(b[name], props));
}
const PLAN = { case_noun: 'record', groups: [], economic_factors: [{ id: 'rates', label: 'Rates' }],
  drivers: [{ id: 'risk_avoided', label: 'Losses avoided', asks: [] }, { id: 'time_saved', label: 'Time saved', asks: [] }] };
const A1 = { id: 'a1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: '' };
const A2 = { id: 'a2', name: '', how: 'amt', dir: 'down', value: 5000, to: 'risk_avoided', why: '' };
const ANSWERS = { currency: 'USD', drivers: { risk_avoided: { on: true, inputs: {} }, time_saved: { on: false, inputs: {} } }, adjustments: [A1, A2] };
const YEARLY = { total: { unit: 'USD', amount: 1.5e6 }, parts: [] };
const run = async (props) => (await load('./src/components/value/StepAdjustments.jsx', 'StepAdjustments'))({ plan: PLAN, answers: ANSWERS, yearly: YEARLY, onAdjustments() {}, status: 'ready', ...props });

test('WZ3-H table', async () => {
  const h = await run({});
  assert.equal((h.match(/data-adjustment-row=/g) || []).length, 2);
  for (const v of ['value="amt"', 'value="pct"', 'value="up"', 'value="down"', 'value="total"', 'value="risk_avoided"']) assert.ok(h.includes(v), v);
  assert.ok(!h.includes('value="time_saved"'));
  assert.ok(!h.includes('factor_'));
  assert.ok(h.includes('Anything you know that go/inspire did not consider?'));
  assert.ok(h.includes('You can skip this step.'));
  assert.ok(h.includes('data-adj-add'));
  assert.ok(h.includes('How the two options work'));
});

test('WZ3-I amounts and summary', async () => {
  const y = { ...YEARLY, adjustments: [{ ...A1, amount: 150000 }], before_adjustments: 1.35e6 };
  const h = await run({ yearly: y });
  const m = h.match(/data-adj-amount="a1"[^>]*>([^<]*)</);
  assert.equal(m[1], `+${moneyText('USD', 150000)}`);
  assert.match(h, /data-adj-amount="a2"[^>]*>not counted yet</);
  const s = h.match(/data-adj-summary=""[^>]*>(.*?)<\/div>/)[1].replace(/<[^>]+>/g, '');
  assert.ok(s.includes('Before your adjustments') && s.includes(moneyText('USD', 1.35e6)) && s.includes(moneyText('USD', 1.5e6)));
  assert.ok(!(await run({})).includes('data-adj-summary'));
});

test('WZ3-J empty and full', async () => {
  const { adjustments, ...none } = ANSWERS;
  const h = await run({ answers: none });
  assert.equal((h.match(/data-adjustment-row=/g) || []).length, 0);
  assert.ok(!/data-adj-add=""[^>]*disabled/.test(h) && !/disabled[^>]*data-adj-add/.test(h));
  const rows = Array.from({ length: 20 }, (_, i) => ({ ...A1, id: `r${i}` }));
  const f = await run({ answers: { ...ANSWERS, adjustments: rows } });
  assert.match(f, /<button[^>]*data-adj-add[^>]*disabled|<button[^>]*disabled[^>]*data-adj-add/);
});

test('WZ3-K error', async () => {
  const t = 'Lost contract: value must be 0 or more';
  const h = await run({ status: 'error', error: t, yearly: { ...YEARLY, adjustments: [{ ...A1, amount: 150000 }], before_adjustments: 1.35e6 } });
  assert.match(h, new RegExp(`role="status"[^>]*>[^<]*${t}`));
  assert.ok(!h.includes(moneyText('USD', 150000)));
  assert.ok(!h.includes('data-adj-summary'));
});

test('WZ3-L units', async () => {
  const h = await run({});
  assert.ok(h.includes(' / yr'));
  assert.ok(h.includes('$'));
  const row2 = h.slice(h.indexOf('data-adjustment-row="a2"'));
  assert.ok(!/max="100"/.test(row2));
  const row1 = h.slice(h.indexOf('data-adjustment-row="a1"'), h.indexOf('data-adjustment-row="a2"'));
  assert.ok(!/max="100"/.test(row1));
  const d = await run({ answers: { ...ANSWERS, adjustments: [{ ...A1, dir: 'down' }] } });
  assert.match(d, /type="number"[^>]*max="100"|max="100"[^>]*type="number"/);
});
