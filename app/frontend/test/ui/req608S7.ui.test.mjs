// REQ-608 S7 chunk 1: Monitor findings runs#12 (visible Stop), #13 (Start a new run when stopped), #14 (one Run again),
// #16 (failure choices in one row), #18 (neutral bar when stopped).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const MIN = 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const RUNS = {
  live: { life_cycle_state: 'RUNNING', start_time: Date.now() - 30 * MIN, tasks: [] },
  stopped: { life_cycle_state: 'TERMINATED', result_state: 'CANCELED', start_time: Date.now() - 60 * MIN, end_time: Date.now() - MIN, tasks: [] },
  failed: { life_cycle_state: 'TERMINATED', result_state: 'FAILED', state_message: 'Workload failed', start_time: Date.now() - 60 * MIN, end_time: Date.now() - MIN, tasks: [] },
};
function open(kind) {
  const run = RUNS[kind];
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', completed_percent: 13,
      completed_on: null, last_updated: ago(MIN), processing_status: kind === 'live' ? 'processing' : 'done' } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', run_page_url: 'https://workspace.example.com/#job/1/run/777', ...run }));
  };
  return openUi('monitor', {}, '', { mount });
}
const hero = (page) => page.locator('[data-monitor-hero]').first();

test('runs#12 B5 D3: a running run shows an outlined destructive "Stop this run" in the header, not only in More', async () => {
  const ui = await open('live');
  try {
    const stop = hero(ui.page).getByRole('button', { name: 'Stop this run' });
    await stop.waitFor({ timeout: 15000 });
    assert.equal(await stop.getAttribute('data-variant'), 'danger');
    await ui.page.getByRole('button', { name: /^More$/ }).click();
    assert.equal(await ui.page.getByRole('menuitem', { name: 'Stop this run' }).count(), 0, 'not duplicated in More');
  } finally { await ui.close(); }
});

test('runs#13 G3: a stopped run has a primary "Start a new run" in the hero', async () => {
  const ui = await open('stopped');
  try {
    await ui.page.getByText('Stopped', { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await hero(ui.page).locator('button[data-variant="primary"]', { hasText: 'Start a new run' }).count(), 1);
  } finally { await ui.close(); }
});

test('runs#18 D2: the progress bar of a stopped run is neutral, not green', async () => {
  const ui = await open('stopped');
  try {
    await ui.page.getByText('Stopped', { exact: true }).waitFor({ timeout: 15000 });
    const cls = await ui.page.locator('[role="progressbar"] > div').getAttribute('class');
    assert.doesNotMatch(cls, /bg-success/);
  } finally { await ui.close(); }
});

test('runs#14 C3 and runs#16 E4: a failed run has one Run again (the header) and its choices sit in one row', async () => {
  const ui = await open('failed');
  try {
    await ui.page.locator('[data-testid="monitor-failure-choices"]').waitFor({ timeout: 15000 });
    assert.equal(await ui.page.getByRole('button', { name: 'Run again' }).count(), 1, 'one Run again');
    assert.equal(await hero(ui.page).getByRole('button', { name: 'Run again' }).count(), 1, 'it is the header button');
    const tops = await ui.page.locator('[data-testid="monitor-failure-choices"] li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.ok(tops.length >= 2 && new Set(tops).size === 1, `choices share one row: ${tops}`);
  } finally { await ui.close(); }
});
