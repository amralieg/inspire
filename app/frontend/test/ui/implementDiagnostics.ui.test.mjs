import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSpecFromUseCase } from '../../src/lib/implementWizard.js';
import { INSPIRE_NEW_ISSUE_URL, REPORT_ISSUE_NOTE } from '../../src/lib/issues.js';
import { HARNESS_INSPIRE_URL, HARNESS_USE_CASE, HARNESS_SETTINGS, HARNESS_SESSION_ID } from './implementFixtures.js';
import { closeBrowser, openUi, painted } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const SECRET_TABLE = 'main.s.orders';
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
  steps: [step('Plan', 'ended_success', '2026-11-08T10:01:00.000Z'), step('Preview run', 'ended_error', '2026-11-08T10:12:00.000Z', ERROR)],
};

const grantClipboard = async (page, origin) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.context().route('https://github.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>new issue</title>' }));
};

async function openCard(state = STATE) {
  const ui = await openUi('implement', state, '', { init: grantClipboard });
  try {
    await ui.page.locator('[data-progress-card] [data-diagnostics-report]').waitFor({ timeout: 15000 });
    await painted(ui.page);
  } catch (e) {
    await ui.close();
    throw e;
  }
  return ui;
}

const boxes = (page) => page.locator('[data-progress-card]').evaluate((card) => {
  const of = (sel) => { const r = card.querySelector(sel).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const c = card.getBoundingClientRect();
  return { card: { left: c.left, right: c.right }, show: of('[data-progress-show]'), report: of('[data-diagnostics-report]') };
});

const ROW = ['data-progress-show', 'data-diagnostics-report'];

async function assertRow(page, rtl) {
  const order = await page.locator('[data-progress-card] [data-progress-show]').evaluate((show) => [...show.parentElement.children]
    .map((el) => ['data-progress-show', 'data-diagnostics-report'].find((a) => el.hasAttribute(a)))
    .filter(Boolean));
  assert.deepEqual(order, ROW, 'Report issue follows Show progress in one row of the card');
  const b = await boxes(page);
  assert.ok(Math.abs(b.report.top - b.show.top) < 2, `Report issue sits on the Show progress line: ${JSON.stringify(b)}`);
  for (const x of [b.show, b.report]) assert.ok(x.left >= b.card.left - 0.5 && x.right <= b.card.right + 0.5, 'nothing spills out of the card');
  const gap = rtl ? b.show.left - b.report.right : b.report.left - b.show.right;
  assert.ok(gap >= 0 && gap <= 12, `Report issue sits right next to Show progress (${gap}px, ${rtl ? 'right to left' : 'left to right'})`);
}

const MUST_EXCLUDE = [OWNER, SECRET_TABLE, 'basket_size', 'Gold', 'workspace.example.com', ['', 'Users', 'owner'].join('/'), 'Acme'];
const assertClean = (what, text) => {
  assert.ok(!text.includes('<text>'), `${what} holds no '<text>' placeholder`);
  for (const secret of MUST_EXCLUDE) assert.ok(!text.includes(secret), `${what} never holds ${secret}`);
  assert.doesNotMatch(text, /https?:\/\/|dapi[0-9a-f]{8}/, `${what} holds no URL or token`);
};


test('the failed card shows exactly one Report issue after Show progress and no download or copy button, left to right and right to left', async () => {
  const ui = await openCard();
  const { page } = ui;
  try {
    const card = page.locator('[data-progress-card]');
    assert.equal(await card.locator('[data-diagnostics-report]').count(), 1);
    assert.equal(await card.locator('[data-diagnostics-download], [data-diagnostics-copy], [data-diagnostics-note], [data-diagnostics-said]').count(), 0, 'no download, copy or note row in the card');
    assert.equal(await card.getByText(/Download diagnostics|Copy diagnostics/).count(), 0);
    await assertRow(page, false);
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    await painted(page);
    assert.equal(await card.locator('[data-diagnostics-report]').evaluate((el) => el.matches(':dir(rtl)')), true);
    await assertRow(page, true);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Report issue opens a dialog whose text is the diagnostics text, already on the clipboard, with Copy and a prefilled GitHub link (must-exclude: no email, path, host, token or table name; the error stays)', async () => {
  const ui = await openCard();
  const { page } = ui;
  try {
    const routeAnswer = page.waitForResponse((r) => r.url().includes('/api/inspire/implement/diagnostics'));
    await page.locator('[data-progress-card] [data-diagnostics-report]').click();
    const dialog = page.locator('[data-diagnostics-dialog]');
    await dialog.waitFor();
    const textEl = dialog.locator('[data-diagnostics-text]');
    await textEl.waitFor();
    const shown = (await textEl.textContent()).trim();
    const route = await (await routeAnswer).json();
    assert.ok(route && route.text, 'the diagnostics route answers');
    assert.equal(shown, route.text.trim(), 'the dialog shows the diagnostics route text');
    assert.equal((await page.evaluate(() => navigator.clipboard.readText())).trim(), shown, 'the text is already on the clipboard');
    assert.match((await dialog.innerText()), /already copied/);
    for (const fact of ['Build status: failed', 'Job id: 77', 'Build run id: 5555', '- Preview run: error', 'UNRESOLVED_COLUMN.WITH_SUGGESTION', 'cannot be resolved']) {
      assert.ok(shown.includes(fact), `the text says ${fact}`);
    }
    assertClean('the shown text', shown);
    await page.evaluate(() => navigator.clipboard.writeText('cleared'));
    await dialog.locator('[data-diagnostics-copy]').click();
    await dialog.getByRole('button', { name: 'Copied' }).waitFor();
    assert.equal((await page.evaluate(() => navigator.clipboard.readText())).trim(), shown, 'dialog Copy copies the same text');
    const github = dialog.locator('[data-diagnostics-github]');
    assert.equal(await github.getAttribute('target'), '_blank');
    assert.equal(await github.getAttribute('rel'), 'noopener noreferrer');
    const href = await github.getAttribute('href');
    const url = new URL(href);
    assert.equal(`${url.origin}${url.pathname}`, INSPIRE_NEW_ISSUE_URL);
    assert.deepEqual(url.searchParams.get('title'), route.issue.title);
    assert.match(url.searchParams.get('title'), /^Build failed at Preview run in go\/inspire 1\.5\.0$/);
    assert.equal(url.searchParams.get('body'), route.issue.body);
    assert.match(url.searchParams.get('body'), /Build step: Preview run \(error\)/);
    assertClean('the issue URL', `${url.searchParams.get('title')}\n${url.searchParams.get('body')}`);
    assert.match(decodeURIComponent(href), /UNRESOLVED_COLUMN/, 'the issue holds the error class');
    const [tab] = await Promise.all([page.context().waitForEvent('page'), github.click()]);
    await tab.waitForLoadState();
    assert.equal(tab.url(), href, 'Open GitHub opens the prefilled issue in a new tab');
    assert.equal(await tab.evaluate(() => window.opener), null, 'the new tab cannot reach the App');
    await tab.close();
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the Build page reads no diagnostics until Report issue is clicked, and the keyboard reaches Report issue right after Show progress', async () => {
  const ui = await openCard();
  const { page } = ui;
  const reads = [];
  page.on('request', (r) => { if (r.url().includes('/api/inspire/implement/diagnostics')) reads.push(r.url()); });
  try {
    const card = page.locator('[data-progress-card]');
    await page.waitForTimeout(1500);
    assert.deepEqual(reads, [], 'loading and polling the Build page sends no diagnostics read');
    await card.locator('[data-progress-show]').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-diagnostics-report')), true);
    await page.keyboard.press('Enter');
    await page.locator('[data-diagnostics-dialog] [data-diagnostics-text]').waitFor();
    assert.ok(reads.length >= 1, 'reaching for Report issue reads the diagnostics');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Report issue lists the Job, Genie and App errors, masked, and the failed build page shows the run failure message (REQ-618)', async () => {
  const LIMIT = 'Failed to resolve references: Parameter values exceed the size limit of 10000 characters.';
  const state = {
    ...STATE,
    history: [{ ...STATE.history[0], status_message: '', job_id: '77', app_name: 'acme-desk', app_url: 'https://acme-desk-1.aws.databricksapps.com' }],
    steps: [],
    runs: { runs: [{ run_id: 9001, state: { result_state: 'FAILED', state_message: `Run failed with error message ${LIMIT} on 192.0.2.10 for ${OWNER} reading cat.sales.orders` } }] },
    liveLog: `2026-11-08 10:05:00 - DatabricksInspire - INFO - [GENIE N01-U01] [build] Genie error: refresh failed at https://workspace.example.com ${OWNER} cat.sales.orders\n`,
    appExists: false,
    appStatus: 403,
    app: { message: `403 forbidden for ${OWNER}` },
  };
  const ui = await openCard(state);
  const { page } = ui;
  try {
    assert.match(await page.locator('[data-progress-card]').innerText(), /Parameter values exceed the size limit of 10000 characters/, 'the build page shows the run failure message');
    await page.locator('[data-progress-card] [data-diagnostics-report]').click();
    const shown = (await page.locator('[data-diagnostics-dialog] [data-diagnostics-text]').textContent()).trim();
    for (const part of ['- Job: ', '- Genie: ', '- App: ', LIMIT]) assert.ok(shown.includes(part), `the dialog says ${part}`);
    for (const secret of [OWNER, '192.0.2.10', 'cat.sales.orders', 'workspace.example.com']) assert.ok(!shown.includes(secret), `the dialog never holds ${secret}`);
  } finally {
    await ui.close();
  }
});
