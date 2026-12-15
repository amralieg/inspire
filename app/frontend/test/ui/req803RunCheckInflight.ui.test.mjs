// REQ-803 F3: the Data step asks /api/run/check once for a burst of ticks (debounced), aborts the ask a newer one or leaving the step
// supersedes, and a slow answer that arrives after the person left the step raises no console error.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const NAMES = ['alpha', 'beta', 'gamma'];
const mount = (check) => (app) => {
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, schemas: 1, tables: 3 })) }));
  app.post('/api/run/check', check);
};
// the real wizard (the check lives in StartWizard, not in a step): open it and stop on the Data step with "Choose" picked
async function open(check) {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount: mount(check) });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  const next = dialog.getByRole('button', { name: 'Next', exact: true });
  await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
  await next.click();
  await dialog.locator('[data-wiz-path="discover"]').click();
  await next.click();
  const step = dialog.locator('[data-wiz-step="data"]');
  await step.waitFor();
  await step.locator('[data-wiz-kind="choose"]').click();
  return { ui, dialog, step };
}
// The ticks of "quickly" must land inside the 300 ms debounce on any host: find the boxes first, then click all of them in one page.evaluate (a Playwright .check() takes over 300 ms on 4 throttled cores).
const tickAtOnce = async (step, names) => {
  const boxes = [];
  for (const n of names) boxes.push(await step.getByRole('checkbox', { name: n, exact: true }).elementHandle({ timeout: 15000 }));
  // 20 ms apart, so each tick renders on its own (one synchronous burst would batch into one render and prove nothing about the debounce).
  await step.page().evaluate(async (els) => { for (const el of els) { el.click(); await new Promise((r) => setTimeout(r, 20)); } }, boxes);
};
const tick = async (step, names) => { for (const n of names) await step.getByRole('checkbox', { name: n, exact: true }).check({ timeout: 15000 }); };

test('REQ-803 F3: ticking three boxes quickly sends one run check for the whole pick, never overlapping ones', async () => {
  const seen = []; let open_ = 0; let overlap = 0;
  const { ui, step } = await open((req, res) => {
    // express.json has already read the body, so a stream 'end' listener never fires
    seen.push(JSON.stringify(req.body)); open_ += 1; overlap = Math.max(overlap, open_);
    let done = false; const end = () => { if (!done) { done = true; open_ -= 1; } };
    res.on('close', end); setTimeout(() => { res.json({ permissions: [], warnings: [] }); end(); }, 800);
  });
  try {
    await tickAtOnce(step, ['alpha', 'beta', 'gamma']);
    await ui.page.waitForTimeout(3000);
    assert.equal(seen.length, 1, `${seen.length} run checks for 3 quick ticks`);
    assert.equal(overlap, 1);
    for (const n of NAMES) assert.match(seen[0], new RegExp(n), `the one check carries ${n}`);
  } finally { await ui.close(); }
});

test('REQ-803 F3: a run check answered 504 after the person left the step raises no console error', async () => {
  let arrived = 0;
  const { ui, dialog, step } = await open((_req, res) => { arrived += 1; setTimeout(() => res.status(504).json({ error: 'The check took too long' }), 1500); });
  try {
    await tick(step, ['alpha']);
    const deadline = Date.now() + 10000;
    while (!arrived && Date.now() < deadline) await ui.page.waitForTimeout(100);
    assert.equal(arrived, 1, 'the check was asked');
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await ui.page.waitForTimeout(3000);
    assert.deepEqual(ui.pageErrors, [], 'no console error from the late answer');
  } finally { await ui.close(); }
});

// REQ-1234 (second suspect of REQ-585 R9): Next stays off from the moment a step asks the run check until the check answers; before, `pending` was empty
// until the first answer, so Next was enabled while a slow check was still in flight and turned off under the click when the answer was `check_pending`.
test('REQ-1234: Next is off while the run check of the pick is in flight and on once it answers', async () => {
  let answer;
  const { ui, dialog, step } = await open((_req, res) => { answer = () => res.json({ permissions: [], warnings: [] }); });
  try {
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await tick(step, ['alpha']);
    const deadline = Date.now() + 10000;
    while (!answer && Date.now() < deadline) await ui.page.waitForTimeout(50);
    assert.ok(answer, 'the check was asked');
    assert.equal(await next.isDisabled(), true, 'Next is off while the check is in flight');
    answer();
    await ui.page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => b.textContent.trim() === 'Next' && !b.disabled), null, { timeout: 10000 });
  } finally { await ui.close(); }
});
