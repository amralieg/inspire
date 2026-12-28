import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSpecFromUseCase } from '../../src/lib/implementWizard.js';
import { HARNESS_INSPIRE_URL, HARNESS_USE_CASE, HARNESS_SETTINGS, HARNESS_SESSION_ID } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';

const OWNER = ['owner', 'example.com'].join('@');
const SECRET_TABLE = 'main.s.orders';
const N = 600;
const ERROR = `[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column with name \`basket_size\` cannot be resolved in ${SECRET_TABLE} WHERE tier = 'Gold' by ${OWNER}`;
const spec = () => ({
  ...defaultSpecFromUseCase(HARNESS_USE_CASE, { warehouseId: HARNESS_SETTINGS.warehouseId, inspireDatabase: HARNESS_SETTINGS.inspireDatabase, sessionId: HARNESS_SESSION_ID, owner: OWNER }),
  outputs: { dashboard: true, inspire_url: HARNESS_INSPIRE_URL },
});
const step = (phase, status, at, message = '') => ({
  step_id: `${phase}-${status}`, stage_name: 'Implement Use Cases', step_name: `Inspire is working on ${phase.toLowerCase()}`, sub_step_name: 'Completed: n01-u01',
  status, message, last_updated: at, result_json: JSON.stringify({ use_case_id: 'N01-U01', phase, spec_version: 1 }),
});
const STATE = {
  me: { userName: OWNER, displayName: 'Owner' },
  buildStamp: { version: '1.5.0', shell: 'feedface00112233' },
  history: [{
    session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'failed', change_classes: 'initial', created_by: OWNER, spec_json: JSON.stringify(spec()),
    status_message: `Preview run failed: ${ERROR}`, job_id: '77', implement_run_id: '5555', last_preview_run_id: '9001',
    notebook_path: `/Users/${OWNER}/inspire/Acme_implemented/N01-U01`, created_at: '2026-11-08T10:00:00.000Z', updated_at: '2026-11-08T10:12:00.000Z',
  }],
  steps: Array.from({ length: N }, (_, i) => ({ ...step('Preview run', 'ended_error', '2026-11-08T10:12:00.000Z', `${ERROR} in use case ${i}`), step_id: `s${i}`, sub_step_name: `Completed: n01-u${i}` })),
};

test.after(closeBrowser);

test('REQ-619: with 600 use case steps the Build page loads and Report issue opens a dialog with the report text', async () => {
  const ui = await openUi('implement', STATE, '', { init: async (page, origin) => { await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin }); } });
  const { page } = ui;
  try {
    const button = page.locator('[data-progress-card] [data-diagnostics-report]');
    await button.waitFor({ timeout: 30000 });
    const answered = page.waitForResponse((r) => r.url().includes('/api/inspire/implement/diagnostics'));
    const start = Date.now();
    await button.click();
    const dialog = page.locator('[data-diagnostics-dialog]');
    await dialog.waitFor();
    const text = dialog.locator('[data-diagnostics-text]');
    await text.waitFor({ timeout: 15000 });
    const route = await (await answered).json();
    assert.ok(Date.now() - start < 10000, 'the report opens in under 10 s');
    assert.match(route.text, /Steps \(600, last 200 shown\)/, 'a run of 600 steps is capped at the last 200 in the report');
    assert.ok(route.text.length < 100000, `the report text is readable in size (${route.text.length})`);
    assert.equal((await text.textContent()).trim(), route.text.trim(), 'the dialog shows the report text');
    assert.ok((await text.textContent()).includes('UNRESOLVED_COLUMN'), 'the errors are in the report');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
