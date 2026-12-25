import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { staysInShowcase } from '../../src/lib/showcase.js';

test.after(closeBrowser);

const REFUSAL = 'Only the person who launched run 777, or an App manager, can cancel it. launcher@example.com launched it; ask them or an App manager.';
const besides403 = (errors) => errors.filter((e) => !/status of 403/.test(e));

function runBackend({ verdict = { allowed: true }, finished = false } = {}) {
  const calls = { posts: 0, checks: 0 };
  let run = finished ? { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' } : { life_cycle_state: 'RUNNING' };
  const mount = (app) => {
    app.get('/api/run/777/cancel', (_req, res) => { calls.checks += 1; res.json(verdict); });
    app.post('/api/run/777/cancel', (_req, res) => {
      calls.posts += 1;
      run = { life_cycle_state: 'TERMINATED', result_state: 'CANCELED' };
      res.json({ ok: true });
    });
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', ...run }));
    app.get('/api/inspire/session', (_req, res) => res.json({ session: {
      session_id: '42', business_name: 'Acme Retail', completed_percent: finished ? 100 : 40,
      processing_status: finished ? 'done' : 'running', completed_on: finished ? '2026-11-01T00:00:00Z' : null,
    } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
  };
  return { calls, mount };
}

test('the person who launched a running Discover run stops it after one confirm that names the business, and the page shows it stopped', async () => {
  const { calls, mount } = runBackend();
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Stop this run' }).click(); // REQ-608 runs#12: Stop is a header button
    const confirm = ui.page.getByRole('group', { name: 'Stop this run' });
    assert.match(await confirm.innerText(), /Stop the Discover run for Acme Retail\? What the run already wrote stays\./);
    assert.equal(calls.posts, 0, 'nothing is sent before the confirm');
    await confirm.getByRole('button', { name: 'Stop the run' }).click();
    await until(() => calls.posts === 1, 'the stop request');
    await ui.page.getByText('Stopped', { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await ui.page.getByText('The run was stopped before it finished and what it already wrote stays, so start a new run on the Start page if you need the rest.').count(), 1);
    assert.equal(await ui.page.getByRole('button', { name: 'Stop this run' }).count(), 0);
    assert.equal(calls.posts, 1);
    assert.deepEqual(besides403(ui.pageErrors), []);
  } finally {
    await ui.close();
  }
});

test('a double click on Stop the run sends one request', async () => {
  const { calls, mount } = runBackend();
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Stop this run' }).click(); // REQ-608 runs#12: Stop is a header button
    await ui.page.getByRole('button', { name: 'Stop the run' }).dblclick();
    await ui.page.getByText('Stopped', { exact: true }).waitFor({ timeout: 10000 });
    await idle(ui.page);
    assert.equal(calls.posts, 1);
  } finally {
    await ui.close();
  }
});

test('someone who did not launch the run sees why in the words the cancel route returns, and no Stop control or request', async () => {
  const { calls, mount } = runBackend({ verdict: { allowed: false, error: REFUSAL, policy: { route: 'POST /api/run/:runId/cancel', rule: 'launcher' } } });
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    const why = ui.page.getByRole('status').filter({ hasText: 'Only the person who launched run 777' });
    await why.waitFor({ timeout: 10000 });
    assert.equal(await why.innerText(), REFUSAL);
    assert.equal(await ui.page.getByRole('button', { name: 'Stop this run' }).count(), 0);
    assert.equal(calls.posts, 0);
  } finally {
    await ui.close();
  }
});

test('a finished run offers no Stop and never asks whether it may be stopped', async () => {
  const { calls, mount } = runBackend({ finished: true });
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    await ui.page.getByText('Completed', { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await ui.page.getByRole('button', { name: 'Stop this run' }).count(), 0);
    assert.equal(calls.checks, 0);
    assert.equal(calls.posts, 0);
  } finally {
    await ui.close();
  }
});

test('the demo shows the recorded Monitor page but never offers Stop on it', () => {
  assert.equal(staysInShowcase('monitor'), true, 'the demo walks through its recorded Monitor page');
  const src = (name) => fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', name), 'utf8');
  assert.match(src('App.jsx'), /runId=\{inDemo \? null : runId\}/, 'a demo hands Monitor no run to stop');
  assert.match(src('pages/MonitorPage.jsx'), /const canStop = !showcase && \(runId \? runInfo : planRunId\) && \(isPending \|\| isRunning\) && stopAllowed;/, 'Monitor offers Stop only outside a demo');
});

// RC5-DIS-06a/06b/07: Monitor opened from a session (no run id) finds its one run through the session's plan row.
function sessionOnlyBackend({ rows, session, onAgain } = {}) {
  const calls = { posts: 0, agains: 0 };
  const mount = (app) => {
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: rows }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.post('/api/run/777/cancel', (_req, res) => { calls.posts += 1; res.json({ ok: true }); });
    app.post('/api/run/777/again', (_req, res) => { calls.agains += 1; res.json({ run_id: 888 }); });
    app.get('/api/inspire/session', (_req, res) => res.json({ session }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
  };
  return { calls, mount };
}
const ROW = (extra = {}) => ({ plan_id: 'p1', status: 'running', job_run_id: '777', domain: 'Booking', ...extra });
const LIVE_SESSION = { session_id: '42', business_name: 'Acme Retail', completed_percent: 40, processing_status: 'running', completed_on: null };

test('RC5-DIS-06a T-DIS-12: a running session opened without a run id offers Stop in More, the confirm says what stops, and Keep it running sends nothing', async () => {
  const { calls, mount } = sessionOnlyBackend({ rows: [ROW()], session: LIVE_SESSION });
  const ui = await openUi('monitor', {}, '&run=none', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Stop this run' }).click(); // REQ-608 runs#12: Stop is a header button
    const confirm = ui.page.getByRole('group', { name: 'Stop this run' });
    assert.match(await confirm.innerText(), /What the run already wrote stays/);
    await confirm.getByRole('button', { name: 'Keep it running' }).click();
    assert.equal(calls.posts, 0);
  } finally { await ui.close(); }
});

test('RC5-DIS-06b T-587-UI-09: More names the runs page of the session and opens it', async () => {
  const { mount } = sessionOnlyBackend({ rows: [ROW(), ROW({ plan_id: 'p2', status: 'deferred', job_run_id: null })], session: LIVE_SESSION });
  const ui = await openUi('monitor', {}, '&run=none', { mount });
  try {
    assert.equal(await ui.page.getByRole('button', { name: /^More$/ }).count(), 0, 'no More menu (REQ-1546)');
    await ui.page.getByRole('button', { name: 'All runs of this session' }).click();
    await until(async () => (await ui.page.evaluate(() => window.__runsOpened)) === true, 'the runs page opens');
    // two plan rows: Monitor cannot tell which one to stop, so it offers no Stop
    assert.equal(await ui.page.getByRole('button', { name: 'Stop this run' }).count() + await ui.page.getByRole('menuitem', { name: 'Stop this run' }).count(), 0);
  } finally { await ui.close(); }
});

test('RC5-DIS-07 T-DIS-14: a run that finished with no use cases says run again and offers Try again, which starts the run again', async () => {
  const session = { session_id: '42', business_name: 'Acme Retail', completed_percent: 100, processing_status: 'done', completed_on: '2026-11-01T00:00:00Z',
    results_json: { domains: [], run_status: 'success' } };
  const { calls, mount } = sessionOnlyBackend({ rows: [ROW({ status: 'done' })], session });
  const ui = await openUi('monitor', {}, '&run=none', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Try again' }).first().click();
    await until(() => calls.agains === 1, 'the run is started again');
  } finally { await ui.close(); }
});

// RC5-MON-01 T-593-M1-01: a finished plan run opened by session id (no run id) offers the one Open Job Run link, and More has no second copy of it.
test('RC5-MON-01 T-593-M1-01: a finished run opened from the session list offers Open Job Run with the job run URL', async () => {
  const url = 'https://workspace.example.com/#job/1/run/777';
  const session = { session_id: '42', business_name: 'Acme Retail', completed_percent: 100, processing_status: 'done', completed_on: '2026-11-01T00:00:00Z',
    results_json: { domains: [{ domain: 'Booking', use_cases: [{ No: 'N01-U01', Name: 'One' }] }], run_status: 'success' } };
  const { mount } = sessionOnlyBackend({ rows: [ROW({ status: 'done' })], session });
  const ui = await openUi('monitor', {}, '&run=none', { mount: (app) => {
    mount(app);
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', run_page_url: url }));
  } });
  try {
    const link = ui.page.getByRole('link', { name: 'Open Job Run' });
    await link.waitFor({ timeout: 10000 });
    assert.equal(await link.getAttribute('href'), url);
    assert.equal(await ui.page.getByRole('button', { name: /^More$/ }).count(), 0, 'no More menu (REQ-1546)');
    assert.equal(await ui.page.getByRole('button', { name: 'Notebook output' }).count() + await ui.page.getByRole('menuitem', { name: 'Notebook output' }).count(), 0, 'one control, not two');
  } finally { await ui.close(); }
});
