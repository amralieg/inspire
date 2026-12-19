// d16 acceptance (REQ-592 T-592-UI-01, T-592-UI-02): each run card on the Runs page and the Monitor header show a "Prompt cache" line.
// The runs route answers run.cache = null (no ledger rows) or { hit_pct, saved_usd } with null for unknown, plus a top-level cache map by session id.
// Written before the implementation; never edited after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const RUNS = [
  { plan_id: 'p-1', session_id: '5001', domain: 'Alpha', status: 'done', cache: { hit_pct: 60, saved_usd: 0.42 } },
  { plan_id: 'p-2', session_id: '5002', domain: 'Beta', status: 'done', cache: { hit_pct: null, saved_usd: null } },
  { plan_id: 'p-3', session_id: '5003', domain: 'Gamma', status: 'done', cache: null },
  { plan_id: 'p-4', session_id: '5004', domain: 'Delta', status: 'done', cache: { hit_pct: 0, saved_usd: null } },
];
const mountRuns = (cache = {}) => (app) => app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: RUNS, cache }));
const card = (page, id) => page.locator(`[data-run-row="${id}"]`);
const cacheLine = (c) => c.locator('[data-prompt-cache]');

test('T-592-UI-01: a run card says "60% cached" and "<$1 saved" under Prompt cache (must-fail on the base)', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns() });
  const { page } = ui;
  try {
    await card(page, 'p-1').waitFor({ timeout: 15000 });
    const text = await cacheLine(card(page, 'p-1')).innerText();
    assert.match(text, /Prompt cache/);
    assert.match(text, /60% cached/);
    assert.match(text, /<\$1 saved/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-592-UI-01: a run with 0 ledger rows shows no Prompt cache line (must-fail on the base)', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns() });
  const { page } = ui;
  try {
    await card(page, 'p-3').waitFor({ timeout: 15000 });
    assert.equal(await cacheLine(card(page, 'p-3')).count(), 0);
    assert.doesNotMatch(await card(page, 'p-3').innerText(), /Prompt cache/);
    assert.equal(await cacheLine(card(page, 'p-1')).count(), 1, 'a run with figures still shows its line');
  } finally { await ui.close(); }
});

test('T-592-UI-02: unknown figures say "Prompt cache: unknown", never 0% or an error, and the card still renders (must-fail on the base)', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns() });
  const { page } = ui;
  try {
    await card(page, 'p-2').waitFor({ timeout: 15000 });
    const text = await cacheLine(card(page, 'p-2')).innerText();
    assert.match(text, /Prompt cache: unknown/);
    assert.doesNotMatch(text, /0%|\$0/);
    assert.match(await card(page, 'p-2').innerText(), /Beta/, 'the run card renders');
    assert.ok(await card(page, 'p-2').getByRole('button', { name: 'Open' }).count());
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-592-UI-02: a known rate with an unknown price says "$ saved unknown"; a real 0% stays 0% (must-fail on the base)', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns() });
  const { page } = ui;
  try {
    await card(page, 'p-4').waitFor({ timeout: 15000 });
    const text = await cacheLine(card(page, 'p-4')).innerText();
    assert.match(text, /0% cached/);
    assert.match(text, /\$ saved unknown/);
  } finally { await ui.close(); }
});

test('T-592-UI-01: the Monitor header of a session shows the same Prompt cache line (must-fail on the base)', async () => {
  const mount = (app) => {
    mountRuns({ 42: { hit_pct: 60, saved_usd: 0.42 } })(app);
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Example Business', completed_percent: 40, processing_status: 'running', completed_on: null } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
    app.get('/api/inspire/match/result', (_req, res) => res.json({ state: 'none' }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ ok: true }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, life_cycle_state: 'RUNNING', result_state: null, state_message: '', tasks: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  const { page } = ui;
  try {
    await page.locator('[data-prompt-cache]').waitFor({ timeout: 15000 });
    const text = await page.locator('[data-prompt-cache]').innerText();
    assert.match(text, /60% cached/);
    assert.match(text, /<\$1 saved/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-592-UI-02: the Monitor of a session with no cache figure shows no Prompt cache line (must-fail on the base)', async () => {
  const ui = await openUi('monitor', {}, '', { mount: mountRuns({}) });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Monitor', exact: true, level: 1 }).waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('[data-prompt-cache]').count(), 0);
    // the must-fail anchor on the base: the Runs page of the same build has the line, so the feature exists only when this passes together with the test above
    const probe = await openUi('runs', {}, '', { mount: mountRuns() });
    try {
      await probe.page.locator('[data-run-row="p-1"]').waitFor({ timeout: 15000 });
      assert.equal(await probe.page.locator('[data-prompt-cache]').count(), 3, 'three of the four runs have a figure or unknown; the 0-row run has none');
    } finally { await probe.close(); }
  } finally { await ui.close(); }
});
