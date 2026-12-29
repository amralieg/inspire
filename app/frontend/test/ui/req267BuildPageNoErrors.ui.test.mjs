import test from 'node:test';
import assert from 'node:assert/strict';
import { built, STUDIO_STATE } from './implementFixtures.js';
import { closeBrowser, expandBuild, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const state = () => ({
  ...STUDIO_STATE,
  history: [built({ status: 'ready_with_warnings' })],
});

for (const width of [1440, 1280]) {
  test(`REQ-267: the Build page of a published MVP at ${width}px answers the app-reads Check with 200 and logs no console error`, async () => {
    const ui = await openUi('implement', state());
    const { page } = ui;
    const checks = [];
    page.on('response', (r) => { if (r.url().includes('/api/inspire/implement/app-reads')) checks.push({ method: r.request().method(), status: r.status() }); });
    try {
      await page.setViewportSize({ width, height: 900 });
      await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
      await expandBuild(page);
      await page.reload();
      await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
      await expandBuild(page);
      await page.waitForResponse((r) => r.url().includes('/api/inspire/implement/app-reads') && r.request().method() === 'POST', { timeout: 20000 });
      assert.ok(checks.some((c) => c.method === 'POST'), 'the Build page asked app-reads');
      assert.deepEqual(checks.filter((c) => c.status !== 200), [], 'every app-reads answer is 200');
      assert.deepEqual(ui.pageErrors, [], 'no console error on the Build page');
    } finally {
      await ui.close();
    }
  });
}
