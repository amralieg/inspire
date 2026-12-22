import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const STEPS = [
  { step_id: '1', stage_name: 'Business Context', step_name: 'Inspire is working on context', sub_step_name: 'Completed', status: 'ended_success', message: 'done', last_updated: '2026-11-15T12:00:00.000Z', progress_increment: 1 },
  { step_id: '2', stage_name: 'Use Case Prioritization', step_name: 'Inspire is working on quality bar', sub_step_name: 'Completed', status: 'ended_success', message: 'done', last_updated: '2026-11-15T12:10:00.000Z', progress_increment: 1 },
];

test('REQ-660: the finished run Overview shows no stages checklist (Setup, Understand the business, ...) and still shows the finished banner (must-keep)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: { ...REVIEW_STATE.results, run_status: 'success' } }, '', { mount: (app) => { app.get('/api/inspire/steps', (_req, res) => res.json({ steps: STEPS })); } });
  try {
    const { page } = ui;
    await toView(page, 'Overview');
    await page.getByText('Every step of the run finished.').waitFor({ timeout: 15000 });
    const main = page.locator('body');
    for (const label of ['Setup', 'Understand the business', 'Implementation', 'Data Filter Label']) {
      assert.equal(await main.getByText(label, { exact: true }).count(), 0, `no "${label}" stage on Overview`);
    }
    assert.equal(await page.getByText('Pipeline stages').count(), 0);
  } finally { await ui.close(); }
});
