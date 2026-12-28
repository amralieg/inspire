import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const hangingFacts = (app) => {
  app.post('/api/inspire/value/scope', () => {});
  mountWizard()(app);
};

test('REQ-482: opening Calculate value shows its spinner within 100 ms of the click, in the same frame as the waiting text', async () => {
  const { ui, card, page } = await openCard(hangingFacts);
  try {
    await page.evaluate(() => {
      window.__seen = null;
      document.addEventListener('click', () => { window.__clickAt = performance.now(); }, true);
      new MutationObserver(() => {
        const body = document.querySelector('[data-wizard-loading]');
        if (body && !window.__seen) window.__seen = { ms: performance.now() - window.__clickAt, spins: body.querySelectorAll('[class*="animate-spin"]').length };
      }).observe(document.body, { childList: true, subtree: true });
    });
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-wizard-loading]').waitFor({ timeout: 5000 });
    const seen = await page.evaluate(() => window.__seen);
    assert.equal(seen.spins, 1, 'the spinner is in the loading note the moment it first appears');
    assert.ok(seen.ms < 100, `the loading note appeared ${Math.round(seen.ms)} ms after the click`);
    assert.match(await dialog.locator('[data-wizard-loading]').innerText(), /Reading your data to plan the value\./);
  } finally { await ui.close(); }
});
