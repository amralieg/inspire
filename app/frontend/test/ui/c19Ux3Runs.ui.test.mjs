// c19 ux_3 acceptance (REQ-606 findings 8, 9, 11, 12, 13; T-606-14..18): the Runs list. Written first; must fail on 0423dd0ba.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const open = (draft) => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
const DISCOVER = { path: 'discover', domains: DOMAINS, hubs: HUBS };
const tables = (schema, n) => Array.from({ length: n }, (_, i) => `main.${schema}.t${String(i + 1).padStart(2, '0')}`);
const ORDERED = { path: 'discover', hubs: [], domains: [
  { name: 'Sales', tables: tables('sal', 20), signal: 10, signalText: 'discounts' },
  { name: 'Finance', tables: tables('fin', 20), signal: 90, signalText: 'write-offs' },
  { name: 'Supply Chain', tables: tables('sup', 20), signal: 50, signalText: 'delays' },
] };
const rowsOf = async (page) => {
  const step = page.locator('[data-wiz-step="runsPlan"]');
  await step.waitFor({ timeout: 15000 });
  return { step, rows: step.locator('[data-run-row]') };
};

test('T-606-14: each run row has one control for run now (its checkbox); the mode is plain text that follows it', async () => {
  const ui = await open(DISCOVER);
  try {
    const { rows } = await rowsOf(ui.page);
    const row = rows.nth(0);
    assert.equal(await row.locator('input[type="checkbox"]').count(), 1);
    const bb = await row.locator('input[type="checkbox"]').boundingBox();
    assert.ok(bb.width >= 24 && bb.height >= 24, `RC11K3-K02-02: run checkbox ${bb.width}x${bb.height} is under 24x24`);
    assert.equal(await row.locator('[data-run-mode]').evaluate((el) => el.tagName === 'BUTTON' || el.closest('button') !== null), false, 'the mode is not a button');
    const modes = () => rows.evaluateAll((els) => els.map((el) => el.querySelector('[data-run-mode]').textContent.trim()));
    const box = row.locator('input[type="checkbox"]');
    const first = (await box.isChecked()) ? 'Runs now' : 'Waits';
    assert.equal((await modes())[0], first);
    await box.click();
    assert.equal((await modes())[0], first === 'Runs now' ? 'Waits' : 'Runs now');
  } finally { await ui.close(); }
});

test('T-UX-W16: each run has Up and Down buttons (ends disabled) and Alt+ArrowDown on the focused row moves it; the handle stays, >= 24x24', async () => {
  const ui = await open(ORDERED);
  try {
    const { step, rows } = await rowsOf(ui.page);
    const handle = step.getByRole('button', { name: 'Reorder run 1' });
    assert.equal(await handle.count(), 1);
    const box = await handle.boundingBox();
    assert.ok(box.width >= 24 && box.height >= 24, `handle is ${box.width}x${box.height}`);
    assert.equal(await step.getByRole('button', { name: /^Move run \d+ up$/ }).count(), 3);
    assert.equal(await step.getByRole('button', { name: 'Move run 1 up' }).isDisabled(), true, 'first run cannot go up');
    assert.equal(await step.getByRole('button', { name: 'Move run 3 down' }).isDisabled(), true, 'last run cannot go down');
    await step.getByRole('button', { name: 'Move run 1 down' }).click(); // REQ-648: the list starts ranked Finance, Supply Chain, Sales
    assert.match(await rows.nth(1).innerText(), /2\.\s*Finance/);
    await handle.focus();
    await ui.page.keyboard.press('Alt+ArrowDown');
    const focused = await ui.page.evaluate(() => { const a = document.activeElement; return { name: a.getAttribute('aria-label'), row: a.closest('[data-run-row]')?.innerText.slice(0, 12) }; });
    assert.equal(focused.name, 'Reorder run 2');
    assert.match(focused.row, /2\.\s*Supp/);
    await step.getByRole('button', { name: 'Move run 3 up' }).focus();
    await ui.page.keyboard.press('Alt+ArrowUp');
    assert.match(await rows.nth(1).innerText(), /2\.\s*Sales/, 'Alt+Arrow works from any control of the focused row');
  } finally { await ui.close(); }
});

// REQ-648 supersedes T-606-16 (Domains order, top 2 ticked): runs rank by business fit, best first, all ticked.
test('T-606-16: runs rank by business fit and the top 2 are ticked (REQ-587 owner answer)', async () => {
  const ui = await open(ORDERED);
  try {
    const { rows } = await rowsOf(ui.page);
    const names = await rows.evaluateAll((els) => els.map((el) => el.querySelector('b').textContent.replace(/^\d+\.\s*/, '')));
    assert.deepEqual(names, ['Finance', 'Supply Chain', 'Sales']);
    assert.deepEqual(await rows.evaluateAll((els) => els.map((el) => el.querySelector('input[type="checkbox"]').checked)), [true, true, false]);
  } finally { await ui.close(); }
});

test('T-606-17: a merge offer sits inside the run row it merges and accepting it merges', async () => {
  const ui = await open(DISCOVER);
  try {
    const { step, rows } = await rowsOf(ui.page);
    const offer = step.locator('[data-run-row] [data-merge-offer]');
    assert.equal(await offer.count(), 1);
    assert.equal(await step.locator('[data-merge-offer]').count(), 1);
    assert.match(await rows.filter({ has: ui.page.locator('[data-merge-offer]') }).innerText(), /Facilities/);
    await offer.getByRole('button', { name: /merge/i }).click();
    await step.locator('[data-run-row]').nth(4).waitFor();
    assert.equal(await step.locator('[data-run-row]').count(), 5);
    assert.equal(await step.locator('[data-merge-offer]').count(), 0);
  } finally { await ui.close(); }
});

test('T-606-18: the step draws no [data-runs-footer]; footerText matches the row labels', async () => {
  const ui = await open(DISCOVER);
  try {
    const { step } = await rowsOf(ui.page);
    assert.equal(await step.locator('[data-runs-footer]').count(), 0);
    const { planRuns, footerText } = await import('../../src/lib/runPlanner.js');
    assert.equal(footerText(planRuns({ domains: DOMAINS, hubs: HUBS }), 'Discover'), '2 Runs now, 4 Waits'); // REQ-587 owner answer: top 2 selected by default (was 2 Runs now, 4 Waits)
  } finally { await ui.close(); }
});
