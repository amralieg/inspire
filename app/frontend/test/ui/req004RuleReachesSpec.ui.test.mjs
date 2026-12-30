import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, profileAt, startMvp, stubMoney } from './uiSupport.mjs';
import { MONEY_PROFILE } from './implementFixtures.js';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const stubPreview = (page) => stubMoney('value-preview', () => ({ rows: [{ stake: 1, currency: 'USD' }] }), [])(page);
const submittedSpec = (made) => {
  const inserts = made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'));
  assert.equal(inserts.length, 1, 'one version was written');
  return JSON.parse(inserts[0].parameters.find((p) => p.name === 'spec').value);
};

test('closed periods and statuses typed in the wizard travel in the spec the build is started with (REQ-004)', async () => {
  const ui = await openUi('wizard', ME, '', { init: async (page) => { await profileAt([], MONEY_PROFILE)(page); await stubPreview(page); } });
  const { page } = ui;
  try {
    await goToStep(page, 'Measure');
    for (let i = 0; i < 6 && !(await page.locator('[data-money-window]').isVisible()); i += 1) await page.locator('[data-money-next]').click();
    await page.locator('[data-money-window]').fill('3');
    for (let i = 0; i < 6 && !(await page.locator('[data-money-statuses]').isVisible()); i += 1) await page.locator('[data-money-next]').click();
    await page.locator('[data-money-statuses]').fill('closed, paid');
    await page.locator('[data-money-status-column]').fill('status');
    await startMvp(page);
    for (let i = 0; i < 150 && !ui.made.sqlCalls.some((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec')); i += 1) await page.waitForTimeout(100);
    const money = submittedSpec(ui.made).money;
    assert.equal(money.window.periods, 3, 'the closed periods typed are in the spec');
    assert.deepEqual(money.statuses, ['closed', 'paid'], 'the statuses typed are in the spec');
    assert.equal(money.status_column, 'status', 'the status column typed is in the spec');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
