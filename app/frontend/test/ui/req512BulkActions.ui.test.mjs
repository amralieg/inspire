// REQ-512 item 36 (Amr, 11-24 00:06: "the same actions at individual level will appear too when user select multiple use cases so you can do
// it in bulk"): with 2 rows ticked, each bulk button acts on exactly those 2. Coverage for ResultsPage.jsx:2120-2123 (ValueBulkBar onGenerate,
// onBuild) and :2310 (the build queue status); req511Review test 7 only checks the buttons are present.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openUi } from './uiSupport.mjs';
import { openReview, mountReview, DEFAULTS, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { PLAN } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const PICK = ['N01-U02', 'N01-U03'];
async function pickTwo({ page, row }) {
  const names = [];
  for (const no of PICK) {
    await row(no).getByRole('checkbox').first().check();
    names.push((await row(no).locator('[data-row-name]').first().innerText()).replace(/\s+/g, ' ').trim());
  }
  const bar = page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
  await bar.waitFor({ timeout: 10000 });
  return { bar, names };
}

test('B1: Generate docs for 2 opens the docs wizard for those 2 use cases', async () => {
  const r = await openReview();
  try {
    const { bar, names } = await pickTwo(r);
    await bar.getByRole('button', { name: /^Generate docs for 2/ }).click();
    const dialog = r.page.getByRole('dialog', { name: 'Generate documents' });
    await dialog.waitFor({ timeout: 10000 });
    const text = (await dialog.innerText()).replace(/\s+/g, ' ');
    for (const n of names) assert.ok(text.includes(n.slice(0, 20)), `the docs wizard names ${n}: ${text.slice(0, 300)}`);
    assert.deepEqual(r.ui.pageErrors, []);
  } finally { await r.ui.close(); }
});

test('B2: Build MVP for 2 opens the MVP wizard for the first picked use case and says "Building MVP 1 of 2"', async () => {
  const r = await openReview();
  try {
    const { bar, names } = await pickTwo(r);
    await bar.getByRole('button', { name: /^Build MVP for 2/ }).click();
    const wizard = r.page.locator('[data-implement-overlay] [role="dialog"]');
    await wizard.waitFor({ timeout: 15000 });
    assert.ok((await wizard.getAttribute('aria-label') || '').includes(names[0].slice(0, 20)), `the wizard is for ${names[0]}`);
    const queue = r.page.locator('[data-build-queue]');
    await queue.waitFor({ timeout: 5000 });
    assert.match(await queue.innerText(), /Building MVP 1 of 2/);
    assert.deepEqual(r.ui.pageErrors, []);
  } finally { await r.ui.close(); }
});

// REQ-784 (reverses the REQ-467 removal): "Calculate value for N" in the selection bar runs the existing value run on the ticked use cases.
const IDS = SCORED.domains.flatMap((d) => d.use_cases).map((u) => u.No);
const saved = (manual) => ({ version: 1, answers: { shape: 2, calculated: true, ...(manual ? { manual: { amount: 5e5, by: 'me', reason: 'x' } } : {}) },
  yearly: { total: { unit: 'USD', amount: 1.2e6 }, calculated: true } });
// withValue: ids that already have a calculated value; hold: the plan route answers only when released (a run that stays going).
async function openCalc({ withValue = {}, hold = false, state = {} } = {}) {
  const asked = [];
  let release = () => {};
  const gate = new Promise((r) => { release = r; });
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: SCORED, ...state }, '', { mount: (app) => {
    mountReview(app);
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: Object.fromEntries(Object.entries(withValue).map(([id, m]) => [id, saved(m)])) }));
    app.post('/api/inspire/value/case-plan', async (req, res) => { asked.push(req.body.use_case_id); if (hold) await gate; res.json({}); });
  } });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  const want = IDS.length - Object.keys(withValue).length;
  for (let i = 0; i < 100 && asked.length < want; i += 1) await ui.page.waitForTimeout(100); // the background auto run asks for every use case with no value
  await ui.page.waitForTimeout(500);
  asked.length = 0;
  await list.locator('[data-use-case-row]').first().getByRole('checkbox').first().check();
  const bar = ui.page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
  await bar.getByRole('button', { name: 'Select all' }).click();
  return { ui, page: ui.page, bar, asked, release };
}

test('C1: Select all shows "Calculate value for 6" between Build MVP and Generate docs', async () => {
  const r = await openCalc();
  try {
    const names = await r.bar.getByRole('button').allInnerTexts();
    const at = (re) => names.findIndex((n) => re.test(n));
    assert.ok(at(/^Build MVP for 6/) < at(/^Calculate value for 6/) && at(/^Calculate value for 6/) < at(/^Generate docs for 6/), names.join('|'));
  } finally { await r.ui.close(); }
});

test('C2: none has a value: one click starts the run on all ticked, no dialog, the progress panel shows', async () => {
  const r = await openCalc();
  try {
    await r.bar.getByRole('button', { name: /^Calculate value for 6/ }).click();
    await r.page.locator('[data-value-run-progress]').waitFor({ timeout: 10000 });
    assert.equal(await r.page.getByRole('dialog').count(), 0);
    for (let i = 0; i < 50 && r.asked.length < 6; i += 1) await r.page.waitForTimeout(100);
    assert.deepEqual([...r.asked].sort(), [...IDS].sort());
  } finally { await r.ui.close(); }
});

test('C3: some have a value: the dialog counts them, defaults to "Only the K with no value", sends K; "All" sends N', async () => {
  const withValue = { 'N01-U01': false, 'N01-U02': true, 'N01-U03': false };
  for (const all of [false, true]) {
    const r = await openCalc({ withValue });
    try {
      await r.bar.getByRole('button', { name: /^Calculate value for 6/ }).click();
      const dialog = r.page.getByRole('dialog', { name: 'Calculate value' });
      await dialog.waitFor({ timeout: 10000 });
      const text = (await dialog.innerText()).replace(/\s+/g, ' ');
      assert.match(text, /Calculate value for 6 use cases/);
      assert.match(text, /3 of them already have a value, 1 of those edited by you\./);
      assert.ok(await dialog.getByRole('radio', { name: /Only the 3 with no value/ }).isChecked());
      assert.ok(await dialog.getByRole('button', { name: 'Calculate 3', exact: true }).isVisible());
      if (all) await dialog.getByRole('radio', { name: /All 6, from the defaults/ }).check();
      await dialog.getByRole('button', { name: all ? 'Calculate 6' : 'Calculate 3', exact: true }).click();
      await r.page.locator('[data-value-run-progress]').waitFor({ timeout: 10000 });
      const want = all ? IDS : IDS.filter((id) => !(id in withValue));
      for (let i = 0; i < 50 && r.asked.length < want.length; i += 1) await r.page.waitForTimeout(100);
      await r.page.waitForTimeout(300);
      assert.deepEqual([...r.asked].sort(), [...want].sort());
    } finally { await r.ui.close(); }
  }
});

test('C4: while a value run is going the button is disabled with the reason', async () => {
  const r = await openCalc({ hold: true });
  try {
    const button = r.bar.getByRole('button', { name: /^A value run is going: \d+ of \d+$/ });
    for (let i = 0; i < 30 && !(await button.isDisabled()); i += 1) await r.page.waitForTimeout(100);
    assert.ok(await button.isDisabled());
    assert.match(await button.getAttribute('title'), /^A value run is going: \d+ of \d+$/);
  } finally { r.release(); await r.ui.close(); }
});

const REVIEW_STATE_NOWH = { ...REVIEW_STATE, results: SCORED, warehouseId: '' };
test('C5: with no SQL warehouse (the gate a showcase run shares: bulkOn) there is no selection and no Calculate value for N', async () => {
  const ui = await openUi('results', REVIEW_STATE_NOWH, '', { mount: (app) => { app.get('/api/defaults', (_req, res) => res.json({ ...DEFAULTS, warehouseId: '' })); mountReview(app); } });
  try {
    await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    assert.equal(await ui.page.getByRole('button', { name: /^Calculate value for \d/ }).count(), 0);
  } finally { await ui.close(); }
});

// T-784-01 (c40w walk RED "0 of 126 calculated"): 126 use cases, 3 ticked; the saved values load after the click, and the background auto run
// must not add the other 123 to the ticked run: the progress reads "0 of 3", then "1 of 3" after one finishes.
test('C6: 126 use cases, 3 ticked: Calculate value for 3 reads 0 of 3 calculated, then 1 of 3', async () => {
  const base = SCORED.domains[0].use_cases[0];
  const many = { ...SCORED, domains: [{ ...SCORED.domains[0], use_cases: Array.from({ length: 126 }, (_, i) => ({ ...base, No: `M01-U${i + 1}`, Name: `Case ${i + 1}` })) }] };
  const useCases = many.domains[0].use_cases.map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  let openAnswers = () => {};
  const answersGate = new Promise((r) => { openAnswers = r; });
  let firstId = '';
  let go = () => {};
  const planGate = new Promise((r) => { go = r; });
  const puts = [];
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: many }, '', { mount: (app) => {
    app.use((req, _res, next) => { if (req.path.includes('/value/')) puts.push(`${req.method}${req.path.slice(18)}`); next(); });
    mountReview(app);
    app.get('/api/inspire/value/answers', async (_req, res) => { await answersGate; res.json({ answers: {} }); });
    app.post('/api/inspire/value/case-plan', async (req, res) => { await planGate; if (req.body.use_case_id !== firstId) { res.status(500).json({ error: 'not this one' }); return; } res.json({ plan: { ...PLAN, use_case_id: req.body.use_case_id, basis: 'use_case' } }); });
    app.post('/api/inspire/value/preview', (_req, res) => res.json({ yearly: { total: { unit: 'USD', amount: 100 } } }));
    app.put('/api/inspire/value/answers', (_req, res) => res.json({ version: 1, yearly: { total: { unit: 'USD', amount: 100 }, calculated: true } }));
  } });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    const rows = list.locator('[data-use-case-row]');
    await rows.first().waitFor({ timeout: 15000 });
    firstId = await rows.first().getAttribute('data-use-case-no');
    for (let i = 0; i < 3; i += 1) await rows.nth(i).getByRole('checkbox').first().check();
    const bar = ui.page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    await bar.getByRole('button', { name: /^Calculate value for 3/ }).click();
    await ui.page.locator('[data-value-run-progress]').waitFor({ timeout: 10000 });
    openAnswers();
    await ui.page.waitForTimeout(1500);
    const label = ui.page.locator('[data-value-run-label]');
    assert.equal((await label.innerText()).trim(), '0 of 3 calculated');
    go();
    for (let i = 0; i < 100 && !/^1 of 3/.test(await label.innerText()); i += 1) await ui.page.waitForTimeout(100);
    assert.equal((await label.innerText()).trim(), '1 of 3 calculated', (await ui.page.locator('[data-use-case-row]').first().innerText()).slice(0, 400) + ' PUT:' + puts.join(',') + ' ERR:' + ui.pageErrors.join('|'));
    // REQ-769: the box with the running total sits on the left of the bar, above the use case list, and has added the finished value.
    const box = await ui.page.locator('[data-value-run-total]').boundingBox();
    const progress = await ui.page.locator("[data-value-run-progress] progress").boundingBox();
    const firstRow = await rows.first().boundingBox();
    assert.ok(box.x + box.width <= progress.x + 1, `total box left of the bar (box ${box.x}+${box.width}, bar ${progress.x})`);
    assert.ok(progress.y + progress.height <= firstRow.y, 'the bar is above the use case list');
    assert.equal((await ui.page.locator('[data-value-run-total] [data-total-amount]').innerText()).trim(), '$100');
  } finally { go(); await ui.close(); }
});
