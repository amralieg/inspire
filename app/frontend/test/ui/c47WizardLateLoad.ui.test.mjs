// C47-CUJ-C-F01 (REQ-E2E-02): a use case context that answers after the wizard's load timeout still opens the wizard.
// Live on the test workspace the first GET /api/inspire/implement/context took 20-27 s against the 20 s timeout; the late 200 was thrown
// away, so the person saw "did not load in time" until Try again. Here the timeout is 1.5 s and the answer comes at 4 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('C47-CUJ-C-F01: a context read that answers after the timeout opens the wizard by itself, with no Try again', async () => {
  let reads = 0;
  const ui = await openUi('wizard', { me: { userName: 'owner@example.com', displayName: 'Owner' } }, '', {
    init: async (page) => {
      await page.addInitScript(() => { window.__wizardLoadTimeoutMs = 1500; });
      await page.route('**/api/inspire/implement/context?*', async (route) => {
        reads += 1;
        await new Promise((r) => { setTimeout(r, 4000); });
        await route.continue();
      });
    },
  });
  const { page } = ui;
  try {
    // While the read is slow the person is told it is taking longer and may still try again.
    await page.locator('[data-wizard-load-error]').waitFor({ timeout: 10000 });
    assert.match(await page.locator('[data-wizard-load-error]').innerText(), /did not load in time/);
    // Nobody presses Try again: the late answer must open the wizard itself (its step bar and body), and the note must be gone.
    // The dev harness mounts effects twice (React StrictMode), so the read count is not asserted; the opened wizard is.
    await page.locator('[data-wizard-header] [aria-current="step"]').waitFor({ timeout: 20000 });
    await page.locator('[data-wizard-body]').waitFor({ timeout: 5000 });
    assert.equal(await page.locator('[data-wizard-load-error]').count(), 0, 'the stall note is gone once the wizard opened');
    assert.ok(reads >= 1, 'the context was read');
  } finally { await ui.close(); }
});
