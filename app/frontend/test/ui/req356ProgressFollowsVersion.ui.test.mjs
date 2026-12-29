import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, expandBuild, openUi } from './uiSupport.mjs';
import { built, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

// REQ-356: after a reload the build progress side panel follows the latest spec_version (v2), not the superseded failed v1 the card no longer shows.
const NOTHING_BUILT = { result_rows: null, asset_status: null, dashboard_id: null, dashboard_url: null, genie_space_id: null, genie_space_url: null,
  app_name: null, app_url: null, alert_id: null, alert_url: null };
const stepRow = (status, at, specVersion) => ({ step_id: `s${specVersion}${status}`, stage_name: 'Implement Use Cases', step_name: 'Inspire is working on genie build',
  sub_step_name: 'Completed: n01-u01', status, message: status === 'ended_error' ? 'the Genie build stopped on a step' : '', last_updated: at,
  result_json: JSON.stringify({ use_case_id: 'N01-U01', phase: 'Genie build', spec_version: specVersion }) });
const NOW = new Date().toISOString();
const history = () => [
  built({ spec_version: 2, status: 'building_outputs', implement_run_id: '5555555555555555', updated_at: NOW, created_at: '2026-11-16T10:15:00.000Z', ...NOTHING_BUILT }),
  built({ spec_version: 1, status: 'failed', status_message: 'the Genie build stopped on a step', updated_at: '2026-11-16T10:20:00.000Z', created_at: '2026-11-16T10:00:00.000Z', ...NOTHING_BUILT }),
];
const steps = [stepRow('started', '2026-11-16T10:00:00.000Z', 1), stepRow('ended_error', '2026-11-16T10:20:00.000Z', 1)];

async function panelAfter(page) {
  await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 20000 });
  await expandBuild(page);
  const panel = page.locator('[data-mvp-progress]');
  await panel.locator('[aria-label="Build stages"]').waitFor({ timeout: 15000 });
  return { text: await panel.innerText(), errors: await panel.locator('[data-stage-state="error"]').count() };
}

test('after a reload the progress panel shows v2 and reads no error stage from the failed v1 (REQ-356)', async () => {
  const ui = await openUi('implement', { ...STUDIO_STATE, history: history(), steps });
  const { page } = ui;
  try {
    const first = await panelAfter(page);
    assert.match(first.text, /Build progress · v2/);
    assert.equal(first.errors, 0, 'v2 shows no error stage from the v1 step');
    await page.reload();
    const again = await panelAfter(page);
    assert.match(again.text, /Build progress · v2/, 'after the reload the panel still follows the newest version');
    assert.doesNotMatch(again.text, /Build progress · v1/);
    assert.equal(again.errors, 0, 'after the reload no stage of v2 reads error because of v1');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the same failed step still marks its own version when v1 is the newest (REQ-356 must-keep)', async () => {
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [history()[1]], steps });
  try {
    const shown = await panelAfter(ui.page);
    assert.match(shown.text, /Build progress · v1/);
    assert.ok(shown.errors >= 1, 'the failed v1 stage reads error on v1');
  } finally {
    await ui.close();
  }
});
