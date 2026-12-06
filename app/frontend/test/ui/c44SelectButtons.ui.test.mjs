// REQ-830: every run is ticked by default (Discover and Match); "Deselect all" clears; "Select recommended" ticks exactly the top 3 by rank.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const open = (draft) => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });

test('T-830-01: all runs ticked by default; Deselect all and Select recommended (top 3) work', async () => {
  const ui = await open({ path: 'discover', domains: DOMAINS, hubs: HUBS });
  try {
    const step = ui.page.locator('[data-wiz-step="runsPlan"]');
    const rows = step.locator('[data-run-row]');
    await rows.first().waitFor({ timeout: 15000 });
    const ticks = () => rows.evaluateAll((els) => els.map((el) => el.querySelector('input[type="checkbox"]').checked));
    assert.deepEqual(await ticks(), [true, true, true, true, true, true], 'every run is ticked by default');
    await step.getByRole('button', { name: 'Deselect all', exact: true }).click();
    await until(async () => (await ticks()).every((t) => !t), 'every run unticked');
    await step.getByRole('button', { name: 'Select recommended', exact: true }).click();
    await until(async () => (await ticks()).filter(Boolean).length === 3, 'three runs ticked');
    assert.deepEqual(await ticks(), [true, true, true, false, false, false], 'the top 3 by rank');
    await step.getByRole('button', { name: 'Select all', exact: true }).click();
    await until(async () => (await ticks()).every(Boolean), 'all ticked again');
    await step.getByRole('button', { name: 'Select recommended', exact: true }).click();
    await until(async () => (await ticks()).filter(Boolean).length === 3, 'recommended unticks the rest');
  } finally { await ui.close(); }
});
