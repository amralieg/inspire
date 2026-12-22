import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };

test('REQ-513: the rendered Start page shows one layout and no A/B/C option picker', async () => {
  const ui = await openUi('choose', EMPTY, '&demo=1', {});
  try {
    const { page } = ui;
    await page.locator('[data-start-new]').first().waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-layout], [data-variant-picker], [data-wireframe], [data-start-layout]').count(), 0);
    assert.equal(await page.getByText(/^Option [ABC]\b/).count(), 0);
    assert.equal(await page.getByRole('tab', { name: /^(A|B|C)$/ }).count(), 0);
  } finally { await ui.close(); }
});
