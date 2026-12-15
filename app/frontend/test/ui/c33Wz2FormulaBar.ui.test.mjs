// REQ-773/776/UPG-01: the formula bar under the title, one box per term, each with Edit to the step that made the number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'wz2-'));
let n = 0;
async function load(file) {
  const outfile = path.join(dir, `b${(n += 1)}.cjs`);
  try {
    await build({
      stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as FormulaBar, formulaBoxesOf } from '${file}'; export { moneyText, recordsOf } from './src/lib/valueWizard.js';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
      bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
    });
  } catch (err) {
    assert.fail(`${file} could not be built: ${String(err.message).split('\n').slice(0, 2).join(' ')}`);
  }
  const b = createRequire(import.meta.url)(outfile);
  return { render: (props) => b.renderToStaticMarkup(b.createElement(b.FormulaBar, props)), boxes: b.formulaBoxesOf, money: b.moneyText, recordsOf: b.recordsOf };
}
const FILE = './src/components/valueWizard/FormulaBar.jsx';

const PLAN = { case_noun: 'record', groups: [{ g: 'A', records_per_year: 9000 }, { g: 'B', records_per_year: 3000 }], economic_factors: [],
  drivers: [{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', asks: [] }, { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', asks: [] }] };
const ANSWERS = { currency: 'USD', attribution_pct: 100, drivers: { risk_avoided: { on: true, inputs: {} }, time_saved: { on: true, inputs: {} } }, story: {} };
const YEARLY = { verb: 'AVOID RISK', currency: 'USD', total: { unit: 'USD', amount: 1.5e6 },
  parts: [{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', amount: 1.2e6 }, { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', amount: 300000 }],
  projection: { years: [{ year: 1, low: 300000, likely: 600000, high: 900000 }, { year: 2, low: 600000, likely: 1200000, high: 1500000 }, { year: 3, low: 750000, likely: 1500000, high: 2000000 }],
    payback_months: 8, roi_3y: 2.1 } };
const FPLAN = { ...PLAN, economic_factors: [{ id: 'brand', label: 'Brand perception', why: '', likely_pct: 3, min_pct: -10, max_pct: 10 }] };
const FANS = { ...ANSWERS, economic_factors: { brand: { on: true } } };
const FYEARLY = { ...YEARLY, parts: [...YEARLY.parts, { id: 'factor_brand', label: 'Brand perception', amount: 50000 }] };
const base = { plan: PLAN, answers: ANSWERS, yearly: YEARLY, status: 'ready', current: 'terms' };
const by = (boxes, id) => boxes.find((b) => b.id === id);

test('WZ2-A: box order, market only when factors apply', async () => {
  const { boxes } = await load(FILE);
  assert.deepEqual(boxes(base).map((b) => b.id), ['volume', 'risk_avoided', 'time_saved', 'adjustments', 'value', 'three_years']);
  assert.deepEqual(boxes({ ...base, plan: FPLAN, answers: FANS, yearly: FYEARLY }).map((b) => b.id), ['volume', 'risk_avoided', 'time_saved', 'market', 'adjustments', 'value', 'three_years']);
});

test('WZ2-B: every box has Edit to its step', async () => {
  const { boxes, render } = await load(FILE);
  const props = { ...base, plan: FPLAN, answers: FANS, yearly: FYEARLY };
  const bs = boxes(props);
  assert.equal(by(bs, 'volume').step, 'data');
  assert.equal(by(bs, 'volume').focus, undefined);
  assert.deepEqual([by(bs, 'risk_avoided').step, by(bs, 'risk_avoided').focus], ['kind:risk_avoided', 'risk_avoided']);
  assert.equal(by(bs, 'market').step, 'market');
  assert.equal(by(bs, 'adjustments').step, 'adjustments');
  assert.equal(by(bs, 'value').step, 'adjustments');
  assert.equal(by(bs, 'three_years').step, 'economics');
  const html = render(props);
  for (const b of bs) assert.match(html, new RegExp(`data-formula-edit="${b.id}" data-edit-step="${b.step}"`));
  assert.equal((html.match(/data-formula-edit=/g) || []).length, bs.length);
  assert.match(html, /aria-label="Edit Records counted"/);
  assert.match(html, /data-value-formula-bar/);
});

test('WZ2-C: boxes not reached say ? and have no Edit', async () => {
  const { boxes, render } = await load(FILE);
  const bs = boxes({ ...base, current: 'kinds' });
  for (const b of bs.filter((x) => x.id !== 'volume')) { assert.equal(b.reached, false); assert.equal(b.text, '?'); assert.match(b.sub, /^step \d+$/); }
  const html = render({ ...base, current: 'kinds' });
  assert.doesNotMatch(html, /data-formula-edit="value"/);
  assert.match(html, /data-formula-edit="volume"/);
});

test('WZ2-D: market factors and the 3-year money, ROI and payback stay', async () => {
  const { boxes, render, money } = await load(FILE);
  const props = { ...base, plan: FPLAN, answers: FANS, yearly: FYEARLY };
  const html = render(props);
  assert.match(html, /data-formula-box="market"/);
  assert.match(html, /Brand perception/);
  const t = by(boxes(props), 'three_years');
  assert.equal(t.text, money('USD', 600000 + 1200000 + 1500000));
  assert.doesNotMatch(t.sub, /ROI/, 'REQ-780: no ROI in the 3-year box');
  assert.match(t.sub, /payback 8 months/);
  assert.equal(by(boxes(props), 'market').text, money('USD', 50000));
});

test('WZ2-E: adjustments, before-adjustments and adjusted parts', async () => {
  const { boxes, money } = await load(FILE);
  const yearly = { ...YEARLY, before_adjustments: 1.355e6,
    parts: [{ ...YEARLY.parts[0], base_amount: 1.205e6 }, YEARLY.parts[1]],
    adjustments: [{ id: 'a1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: '', amount: 150000 }, { id: 'a2', name: 'Lost contract', how: 'amt', dir: 'down', value: 5000, to: 'risk_avoided', why: '', amount: -5000 }] };
  const bs = boxes({ ...base, yearly });
  const a = by(bs, 'adjustments');
  assert.match(a.text, /\+10% New branch network/);
  assert.match(a.text, /[-−].*Lost contract/);
  assert.equal(a.sub, '2 added by you');
  assert.equal(a.source, 'user');
  assert.match(by(bs, 'value').sub, /before your adjustments/);
  assert.ok(by(bs, 'value').sub.includes(money('USD', 1.355e6)));
  assert.equal(by(bs, 'risk_avoided').sub, 'adjusted by you');
});

test('WZ2-F: data saved by an older release renders', async () => {
  const { boxes, render, money } = await load(FILE);
  for (const answers of [ANSWERS, { ...ANSWERS, adjustments: [] }, { ...ANSWERS, drivers: { ...ANSWERS.drivers, gone_kind: { on: true } } }]) {
    const bs = boxes({ ...base, answers });
    assert.equal(by(bs, 'adjustments').text, 'none');
    assert.equal(by(bs, 'adjustments').sub, 'optional');
    assert.equal(by(bs, 'value').text, money('USD', 1.5e6));
    assert.equal(by(bs, 'value').sub, 'full effect');
    assert.equal(bs.length, 6);
    render({ ...base, answers });
  }
  render({ ...base, yearly: { ...YEARLY, projection: undefined }, answers: {} });
});

test('WZ2-G: error never shows an old amount', async () => {
  const { boxes, render } = await load(FILE);
  const bs = boxes({ ...base, status: 'error' });
  for (const id of ['value', 'risk_avoided', 'time_saved']) assert.equal(by(bs, id).text, 'Not set');
  assert.doesNotMatch(render({ ...base, status: 'error' }), /\$1\.5M/);
});

test('WZ2-H: volume source tag', async () => {
  const { boxes } = await load(FILE);
  assert.equal(by(boxes(base), 'volume').source, 'data');
  assert.equal(by(boxes({ ...base, plan: { ...PLAN, groups: [] } }), 'volume').source, 'assumption');
});

// ISS-C86-02: the Data step header read "Records counted 0" while the table had millions of records: a plan that has not counted anything yet is not a count of 0.
test('ISS-C86-02: no counted groups is "Not set", never a 0 count', async () => {
  const { boxes } = await load(FILE);
  for (const plan of [{ case_noun: 'record', drivers: [], economic_factors: [] }, { ...PLAN, groups: [] }]) {
    const vol = by(boxes({ ...base, plan, yearly: null, status: 'loading', current: 'data' }), 'volume');
    assert.equal(vol.reached, true);
    assert.notEqual(vol.text, '0');
    assert.equal(vol.text, 'Not set');
  }
});

test('ISS-C86-02: the bar and the Data step header read one count (recordsOf), exclusions included', async () => {
  const { boxes, recordsOf } = await load(FILE);
  const answers = { ...ANSWERS, excluded_groups: ['B'] };
  const vol = by(boxes({ ...base, answers, current: 'data' }), 'volume');
  assert.equal(recordsOf(PLAN, answers), 9000);
  assert.equal(vol.text, '9,000');
  assert.equal(by(boxes({ ...base, current: 'data' }), 'volume').text, '12,000');
});

test('C86-VALUE-RECORDS0: the Records counted box shows the scope rows before the plan, and "counting…" while the scope is uncounted, never 0', async () => {
  const { boxes } = await load(FILE);
  const early = { plan: { case_noun: 'record', drivers: [], economic_factors: [] }, answers: ANSWERS, yearly: null, status: 'idle', current: 'data' };
  assert.equal(by(boxes({ ...early, scopeRows: 4200000 }), 'volume').text, '4,200,000');
  assert.equal(by(boxes({ ...early, scopeRows: 4200000 }), 'volume').sub, 'records in scope');
  assert.equal(by(boxes({ ...early, scopeRows: null }), 'volume').text, 'counting…');
  assert.equal(by(boxes({ ...base, current: 'data', scopeRows: 5 }), 'volume').text, '12,000', 'a counted plan wins over the scope rows');
});
