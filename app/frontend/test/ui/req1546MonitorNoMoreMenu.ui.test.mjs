// REQ-1546 (Amr 20 Dec): "expand all item in the More menue in Monitro into buttons".
// Acceptance: the Monitor page has no "More" menu button, and every action the More menu held on origin/dev is a visible button by role and name.
// The More menu on origin/dev (src/pages/MonitorPage.jsx menuItems) holds: "All runs of this session", "Run log", "Stage durations",
// "Run again" (failed run with no primary) and "Start a new run" (finished run).
// Fails on origin/dev: the "More" button exists and the actions are role=menuitem inside it, not buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const MINUTE = 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
let n = 0;
const step = (stage, status, extra = {}) => ({ step_id: String(++n), session_id: '42', stage_name: stage, step_name: `${stage} step`, sub_step_name: '',
  status, message: `${stage} message`, progress_increment: 5, last_updated: ago((60 - n) * MINUTE), result_json: {}, ...extra });
const ENDED = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', start_time: Date.now() - 60 * MINUTE, end_time: Date.now() - MINUTE, tasks: [] };
const LIVE = { life_cycle_state: 'RUNNING', start_time: Date.now() - 30 * MINUTE, tasks: [] };
const doneSteps = () => [step('Setup', 'ended_success'), step('Business Understanding', 'ended_success'), step('Data Preparation', 'ended_success'),
  step('Use Case Generation', 'ended_success'), step('Domain Clustering', 'ended_success'), step('Prioritization', 'ended_success'),
  step('Implementation', 'ended_success'), step('Executive Readout', 'ended_success')];
const liveSteps = () => [step('Setup', 'ended_success'), step('Use Case Generation', 'started')];

function backend(steps, run) {
  return (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', create_at: ago(60 * MINUTE),
      completed_percent: run === LIVE ? 50 : 100, completed_on: run === LIVE ? null : ago(MINUTE), last_updated: ago(MINUTE),
      processing_status: run === LIVE ? 'processing' : 'done' } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: req.query.since ? [] : steps }));
    app.post('/api/inspire/ack', (_req, res) => res.json({ success: true }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', run_page_url: 'https://workspace.example.com/#job/1/run/777', ...run }));
  };
}

async function open(steps, run) {
  const ui = await openUi('monitor', {}, '', { mount: backend(steps, run) });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.locator('[data-monitor-hero]').first().waitFor({ timeout: 15000 });
  await ui.page.getByRole('button', { name: 'Run log' }).or(ui.page.getByRole('button', { name: 'More' })).first().waitFor({ timeout: 15000 }).catch(() => {});
  return ui;
}

test('REQ-1546: a finished run on Monitor has no More button and shows Run log, Stage durations and Start a new run as buttons', async () => {
  const ui = await open(doneSteps(), ENDED);
  try {
    const hero = ui.page.locator('[data-monitor-hero]').first();
    assert.equal(await ui.page.getByRole('button', { name: /^More/ }).count(), 0, 'the Monitor page has no "More" menu button');
    assert.equal(await ui.page.getByRole('menuitem').count(), 0, 'no menu items are left on the page');
    for (const name of ['Run log', 'Stage durations', 'Start a new run']) {
      const b = ui.page.getByRole('button', { name: new RegExp(`^${name}$`) });
      assert.ok(await b.count() >= 1, `"${name}" is a button on the page`);
      assert.ok(await b.first().isVisible(), `"${name}" button is visible without opening a menu`);
    }
    assert.ok(await hero.count() === 1);
  } finally {
    await ui.close();
  }
});

test('REQ-1546: a running run on Monitor has no More button and shows Run log and Stage durations as buttons', async () => {
  const ui = await open(liveSteps(), LIVE);
  try {
    assert.equal(await ui.page.getByRole('button', { name: /^More/ }).count(), 0, 'the Monitor page has no "More" menu button');
    for (const name of ['Run log', 'Stage durations']) {
      const b = ui.page.getByRole('button', { name: new RegExp(`^${name}$`) });
      assert.ok(await b.count() >= 1, `"${name}" is a button on the page`);
      assert.ok(await b.first().isVisible(), `"${name}" button is visible without opening a menu`);
    }
  } finally {
    await ui.close();
  }
});
