// a12 (REQ-587; RC0-2-03): an empty plan blocks Start with a plain reason and one next action. Written first, fails on the base.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { planStartable } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

test('RC0-2-03: the Runs step with no runs says why and what to do, and is not ready', async () => {
  const ui = await openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: [], hubs: [], tables: [] }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const reason = step.locator('[data-runs-blocked]');
    await until(async () => (await reason.count()) === 1, 'the reason shows');
    assert.match(await reason.innerText(), /No tables were placed in a run: go back to Data and narrow the scope/);
    assert.equal(await page.locator('output[aria-label="Step ready"]').innerText(), 'no');
  } finally { await ui.close(); }
});

test('RC0-2-03: Start is off for a plan with no run ticked and on for one with a run ticked (must-keep)', () => {
  assert.equal(planStartable({ runs: [] }), false);
  assert.equal(planStartable({ runs: [{ selected: false }] }), false);
  assert.equal(planStartable({ runs: [{ selected: true }] }), true);
  assert.equal(planStartable(null), false);
});
