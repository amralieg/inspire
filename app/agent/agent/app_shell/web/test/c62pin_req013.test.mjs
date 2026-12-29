// C62 pin REQ-013: how the value is measured, the target, and how it is calculated are all in Settings > Measurement.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const VALUE = { promised: { value: 'The desk acts on the channels behind a revenue drop.', benefits: ['Recovered revenue.'],
  estimate: 'Value not measured yet: measure the share of the change by channel from total_amount.' } };
const TARGET = { name: 'kpi_target_value', label: 'Target for the KPI', kind: 'number', group: 'measurement', source: 'app', applies: 'app',
  unit: 'hours', low: null, high: null, low_open: false, high_open: false, whole: false, optional: true, choices: [], many: false, default: '',
  allowed: 'a number, or empty for no target', reason: 'not set until an owner sets it', help: 'The gap is the target minus the latest value.' };
const KPI_RUN = { kpi_name: 'Analyst hours', kpi_unit: 'hours', kpi_direction: 'decrease', kpi_status: 'measured', kpi_latest: 100,
  kpi_baseline: 120, kpi_baseline_on: '2026-10-01', kpi_source: 'inspire', kpi_target: null, kpi_target_text: '', kpi_measured_at: '2026-10-20' };

test('REQ-013: Settings holds how the value is measured, the target, and how it is calculated', async () => {
  const routes = {
    settings: ({ json }) => json(200, { settings: [{ ...TARGET, value: '90', editable: true }], history: [], editable: true, why: '', can_run: false }),
    summary: ({ json }) => json(200, { run: KPI_RUN, categories: {}, note: '' }),
  };
  const { page, context, seen } = await openApp(browser, served.base, appInfo({}, 1, VALUE), { watch: (p) => p.emulateMedia({ reducedMotion: 'reduce' }), hash: '#/n01_u05/dashboard', routes });
  await page.locator('[data-avatar-menu] button').first().click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const group = page.locator('[data-group="measurement"]');
  await group.waitFor({ state: 'visible' });
  assert.match(await group.locator('[data-measure-estimate]').textContent(), /measure the share of the change by channel/, 'how to measure');
  assert.equal(await page.locator('[data-setting="kpi_target_value"]').count(), 1, 'the target is a row in Settings');
  assert.equal(await page.locator('[data-group="impact"] [data-setting="kpi_target_value"]').count(), 0, 'and not in the impact group');
  assert.match(await group.textContent(), /Money on the open records flagged Act now or Review/, 'how it is calculated');
  assert.deepEqual(seen.errors, []);
  await context.close();
});
