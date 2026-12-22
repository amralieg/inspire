import test from 'node:test';
import assert from 'node:assert/strict';
import { FAKE_CLOCK, closeBrowser, openUi, until } from './uiSupport.mjs';
import { DEFAULT_GENERATE, outputTicked, toggleOutput } from '../../src/lib/launchOutputs.js';

test.after(closeBrowser);

test('REQ-135: both outputs are in the default, and a tick toggles exactly one', () => {
  assert.equal(outputTicked(DEFAULT_GENERATE, 'PDF Catalog') && outputTicked(DEFAULT_GENERATE, 'Excel Catalog'), true);
  const noExcel = toggleOutput(DEFAULT_GENERATE, 'Excel Catalog', false);
  assert.equal(noExcel, 'use cases,PDF Catalog');
  assert.equal(toggleOutput(noExcel, 'Excel Catalog', true), DEFAULT_GENERATE);
});

test('REQ-135: the Launch page ticks the Strategy PDF and the Use case Excel and the run carries both; unticking one drops it', async () => {
  const calls = { runs: [] };
  const mount = (app) => {
    app.post('/api/output-folder/check', (_req, res) => res.json({ allowed: true, folder: '/Users/someone@example.com/inspire_out', checked: 'passed' }));
    app.post('/api/run', (req, res) => { calls.runs.push(req.body); res.json({ run_id: 901 }); });
  };
  const ui = await openUi('launch', {}, '', { mount, ...FAKE_CLOCK });
  const { page } = ui;
  try {
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme Retail');
    await page.locator('button[title="main"]').first().click();
    const advanced = page.getByRole('button', { name: /Advanced Settings/ });
    if ((await advanced.getAttribute('aria-expanded')) !== 'true') await advanced.click();
    const pdf = page.getByRole('checkbox', { name: 'Strategy PDF' });
    const excel = page.getByRole('checkbox', { name: 'Use case Excel' });
    assert.equal(await pdf.isChecked(), true);
    assert.equal(await excel.isChecked(), true);
    await excel.uncheck();
    const start = page.getByRole('button', { name: 'Start run' });
    await until(async () => !(await start.isDisabled()), 'Start run on');
    await start.click();
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => calls.runs.length === 1, 'the launch');
    assert.equal(calls.runs[0].params['22_generate'], 'use cases,PDF Catalog');
  } finally {
    await ui.close();
  }
});
