import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSpecFromUseCase } from '../../src/lib/implementWizard.js';
import { HARNESS_INSPIRE_URL, HARNESS_USE_CASE, HARNESS_SETTINGS, HARNESS_SESSION_ID } from './implementFixtures.js';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { mountReview } from './req512Support.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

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

const MANY = 600;
const manyResults = () => {
  const domains = Array.from({ length: 12 }, (_, d) => ({
    domain_name: `Domain ${d}`,
    use_cases: Array.from({ length: MANY / 12 }, (_, i) => {
      const n = d * (MANY / 12) + i;
      return { ...REVIEW_RESULTS.domains[0].use_cases[0], No: `N${String(d + 1).padStart(2, '0')}-U${String(i + 1).padStart(2, '0')}`, Name: `Use case number ${n}`, inspire_score: String((n % 10) + 0.5) };
    }),
  }));
  return { ...REVIEW_RESULTS, domains, delivery_order: domains.flatMap((d) => d.use_cases.map((u) => u.No)) };
};

test('REQ-619: with 600 use cases the Review list loads every use case and the page has no errors', async () => {
  const useCases = manyResults().domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: manyResults() }, '', { mount: mountReview });
  const { page } = ui;
  try {
    const start = Date.now();
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
    assert.ok(Date.now() - start < 20000, 'the Review list opens in under 20 s');
    await page.getByRole('button', { name: new RegExp(`Show all ${MANY}`) }).click();
    await until(async () => (await list.locator('[data-use-case-row]').count()) === MANY, 'every one of the 600 use cases is listed', 30000);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

const manyUseCases = () => manyResults().domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));

test('REQ-619: with 600 use cases in the run the Build page loads and Report issue opens a dialog with the report text', async () => {
  const ui = await openUi('implement', { ...STATE, steps: STATE.steps.slice(0, 5), useCases: manyUseCases(), results: manyResults() }, '', { init: async (page, origin) => { await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin }); } });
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
    assert.ok(route.text.length < 100000, `the report text is readable in size (${route.text.length})`);
    assert.equal((await text.textContent()).trim(), route.text.trim(), 'the dialog shows the report text');
    assert.ok((await text.textContent()).includes('UNRESOLVED_COLUMN'), 'the errors are in the report');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

const PAGES = [['Start', '#/start'], ['Monitor', '#/monitor/42'], ['Review', '#/review/42', /Show all 600/], ['Build', '#/build/42', /\(600\)/], ['Run', '#/run']];
for (const [name, hash, reach] of PAGES) {
  test(`REQ-619: with 600 use cases in the run the ${name} page loads, fits the width and has no errors`, async () => {
    const ui = await openUi('app', { ...REVIEW_STATE, knownRuns: ['42'], useCases: manyUseCases(), results: manyResults() }, hash, { mount: mountReview });
    const { page } = ui;
    try {
      const start = Date.now();
      await page.waitForFunction(() => (document.querySelector('main')?.getBoundingClientRect().height || 0) > 200, null, { timeout: 30000 });
      assert.ok(Date.now() - start < 20000, `the ${name} page opens in under 20 s`);
      await page.waitForTimeout(1500);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
      const body = await page.locator('main').innerText();
      assert.ok(body.trim().length > 100, `the ${name} page shows content`);
      if (reach) assert.match(body, reach, `the ${name} page reaches all 600 use cases`);
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
