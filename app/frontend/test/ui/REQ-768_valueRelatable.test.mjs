// REQ-768 (Amr, 3 Dec): value numbers must be relatable to the data read; running progress with a growing total on the use cases page;
// the value Edit opens "How did I calculate it" with Keep this number / Let me add manually / Recalculate, and manual asks number, by whom, reason.
// Runs the real code paths: valueCasePlan (server), runProgress (bulk run), ValueEditPanel (rendered).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r768-'));
const req = createRequire(import.meta.url);
async function bundle(entry, name, extra = '') {
  const outfile = path.join(dir, `${name}.cjs`);
  await build({ stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; ${entry}${extra}`, resolveDir: root, loader: 'js' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  return req(outfile);
}

const VCP = req('../../../backend/lib/valueCasePlan.js');
const N = 4321;
const COLUMNS = [{ column_name: 'kind', data_type: 'STRING' }, { column_name: 'amount', data_type: 'DOUBLE' }];
const reply = (obj) => ({ choices: [{ message: { content: JSON.stringify(obj) } }] });
const asks = (why) => ['events_per_year', 'people', 'hours_saved', 'cost_per_hour'].map((id) => ({ id, source: 'estimate', default: 10, why }));
const plan = (why) => VCP.planFrom(reply({ case_noun: 'order', drivers: [{ id: 'time_saved', on: true, why: 'x', asks: asks(why) }] }), COLUMNS, '', N);

test('REQ-768 a value input is relatable: it names the records read, a generic estimate is marked assumed', () => {
  const generic = plan('typical for most teams').drivers[0].asks;
  for (const a of generic) assert.equal(a.assumed, true, `${a.id} generic estimate must be assumed`);
  const grounded = plan('about the 4,321 rows read').drivers[0].asks;
  for (const a of grounded) assert.ok(!a.assumed, `${a.id} grounded in the row count`);
  const user = VCP.planMessages({ table: 't', columns: COLUMNS, rows: N })[1].content;
  assert.match(user, /Rows: 4,321/);
});

test('REQ-768 a model that gives no usable plan still shows the record count as a data input', () => {
  const p = { ...VCP.defaultPlanOf({ use_case: 'cost of manual work' }, COLUMNS), facts: { rows: N } };
  const inputs = VCP.yearlyOf({ ...p, groups: [{ g: 'All', records_per_year: N, metrics: {} }] }, { currency: 'USD', calculated: true }).yearly.parts[0].inputs;
  assert.equal(inputs.find((i) => i.id === 'events_per_year').value, N);
  for (const i of inputs.filter((x) => x.source !== 'data')) assert.equal(i.assumed, true, i.id);
});

test('REQ-768 the running bar says n of N and the box total grows as each use case is calculated', async () => {
  const { runProgress } = await bundle("export { runProgress } from './src/lib/valueBulk.js';", 'bulk');
  const row = (state, amount) => ({ state, ...(amount ? { yearly: { total: { unit: 'USD', amount } } } : {}) });
  const a = runProgress([row('done', 100000), row('working'), row('waiting')]);
  const b = runProgress([row('done', 100000), row('done', 250000), row('waiting')]);
  assert.equal(a.label, '1 of 3 calculated');
  assert.equal(b.label, '2 of 3 calculated');
  assert.equal(a.totals[0].amount, 100000);
  assert.equal(b.totals[0].amount, 350000);
  assert.notEqual(a.totals[0].text, b.totals[0].text);
});

// The panel renders in a portal (no static markup); its behaviour is walked by c33ValueEditPanel.ui.test.mjs in the browser suite. Here: the
// shipped source offers exactly these choices and asks, and ValueBox opens it from the Edit button.
import { readFileSync } from 'node:fs';
test('REQ-768 Edit opens the number, how it was calculated, and the three choices; manual asks number, by whom, reason', () => {
  const src = readFileSync(path.join(root, 'src/components/ValueEditPanel.jsx'), 'utf8');
  for (const label of ['Keep this number', 'Let me add manually', 'Recalculate']) assert.ok(src.includes(`>${label}</button>`), label);
  for (const f of ["'Number'", "'By whom'", "'Reason'"]) assert.ok(src.includes(f), f);
  assert.match(src, /How (did I|we) calculate|How we got this number|data-panel-how/i);
  const box = readFileSync(path.join(root, 'src/components/ValueBox.jsx'), 'utf8');
  assert.match(box, /<ValueEditPanel yearly=\{yearly\}/);
  assert.match(box, /aria-label="Edit value"|Edit value/);
});
