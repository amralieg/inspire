// C47-CUJ-A06 (ra1): with the Start wizard open the page behind it is inert and hidden from assistive tech, Tab never leaves the
// modal, a Close role query resolves only inside it, and closing restores the page and returns focus to the opener.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: null, truncated: false, cap: 20 }));

test('C47-CUJ-A06: the Start wizard makes the page behind it inert, traps Tab, and restores both on close', async () => {
  const ui = await openUi('choose', EMPTY, '&demo=1', { mount });
  try {
    const { page } = ui;
    const opener = page.locator('[data-start-new]').first();
    await opener.focus();
    await opener.click();
    const wizard = page.locator('[data-start-wizard]');
    await wizard.waitFor({ timeout: 15000 });
    const inside = () => page.evaluate(() => Boolean(document.activeElement?.closest('[data-start-wizard]')));
    const dump = await page.evaluate(() => [...document.querySelector('[data-start-wizard]').querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].map((e) => `${e.outerHTML.slice(0, 70)}|${e.getClientRects().length}`));
    console.log('FOCUSABLES', JSON.stringify(dump));
    const seq = [];
    for (let i = 0; i < 10; i += 1) { await page.keyboard.press('Tab'); seq.push(await page.evaluate(() => `${document.activeElement?.tagName}:${(document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').slice(0, 20)}|${document.activeElement?.closest('[data-start-wizard]') ? 'in' : 'OUT'}`)); }
    console.log('SEQ', JSON.stringify(seq));
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press('Tab');
      assert.equal(await inside(), true, `Tab ${i + 1} keeps focus inside the wizard: ${await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 160))}`);
    }
    const behind = await page.evaluate(() => [...document.body.children]
      .filter((el) => !el.contains(document.querySelector('[data-start-wizard]')) && !['SCRIPT', 'STYLE'].includes(el.tagName) && el.querySelector('button, a[href], input'))
      .map((el) => el.hasAttribute('inert') && el.getAttribute('aria-hidden') === 'true'));
    assert.ok(behind.length > 0 && behind.every(Boolean), `the page behind is inert and aria-hidden: ${JSON.stringify(behind)}`);
    const closes = page.getByRole('button', { name: /close/i });
    const n = await closes.count();
    assert.ok(n >= 1, 'the modal has a Close button');
    assert.equal(await page.locator('[data-start-wizard] button[aria-label="Close"]').count() >= 1, true);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /close/i.test(b.getAttribute('aria-label') || b.textContent) && !b.closest('[inert]')).every((b) => b.closest('[data-start-wizard]') !== null)), true, 'only modal Close buttons are reachable');
    await page.locator('[data-start-wizard] button[aria-label="Close"]').first().click();
    await wizard.waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await page.locator('[inert], [aria-hidden="true"][data-modal-hidden]').count(), 0, 'nothing stays inert after closing');
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-start-new')), true, 'focus returns to the opener');
  } finally { await ui.close(); }
});
