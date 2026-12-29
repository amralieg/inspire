import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, FAKE_CLOCK, openUi, pollNow } from './uiSupport.mjs';
import { built, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const BUILDING = (page) => page.getByRole('navigation', { name: 'Use cases' }).getByRole('region', { name: 'Building' });
const NOTHING_BUILT = { result_rows: null, asset_status: null, dashboard_id: null, dashboard_url: null, genie_space_id: null, genie_space_url: null,
  app_name: null, app_url: null, alert_id: null, alert_url: null };

test('the card reads MVP queued until the run starts, then MVP running (REQ-355)', async () => {
  const run = { run_id: 5555555555555555, state: { life_cycle_state: 'RUNNING' } };
  const row = (status) => built({ spec_version: 2, status, implement_run_id: String(run.run_id), updated_at: new Date().toISOString(), ...NOTHING_BUILT });
  const failed = built({ spec_version: 1, status: 'failed', status_message: 'the Genie build stopped on a step', ...NOTHING_BUILT });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [row('queued'), failed], implementRun: run }, '', FAKE_CLOCK);
  const { page, made } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await BUILDING(page).getByText('MVP queued', { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await BUILDING(page).getByText('MVP running', { exact: true }).count(), 0, 'a queued build never reads running');
    made.state.history = [row('building_outputs'), failed];
    await pollNow(page);
    await BUILDING(page).getByText('MVP running', { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await BUILDING(page).getByText('MVP queued', { exact: true }).count(), 0, 'a running build never reads queued');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
