// REQ-439: value aggregation. The run's Overview shows the run total (with the reviewed / provisional split and counts), the all-runs panel shows the total across runs,
// and a use case's reader opens "How we got this number" (parts joined by ×, data and estimate chips).
// Usage: --session <finished run id>. Read only.
import { checks, main } from './rowwalk.mjs';
const AMOUNT = /^[^\d]{0,4}\d[\d.,]*\s?[KMBT]?$/;
export const spec = {
  id: 'REQ-439', title: 'Value total per run, across all runs, and How we got this number on a card', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const c = checks();
    a.seen = {};
    await page.locator('nav[aria-label="Results sections"] [data-results-nav-item]').filter({ hasText: /^Overview/ }).first().click({ timeout: 30000 });
    const panel = page.locator('[data-value-run-panel]');
    if (await c.visible(panel, 'run value panel [data-value-run-panel] not shown on Overview', 30000)) {
      a.seen.run = (await panel.locator('[data-value-total] [data-total-amount]').first().innerText()).trim();
      a.seen.runText = (await panel.innerText()).replace(/\s+/g, ' ').trim().slice(0, 300);
      await page.screenshot({ path: `${a.out}/shots/REQ-439_run_${a.viewport || 'vp'}.png` }).catch(() => {});
    }
    await page.locator('nav[aria-label="Results sections"] [data-results-nav-item]').filter({ hasText: /^Use cases/ }).first().click({ timeout: 20000 });
    const row = page.locator('[data-use-case-row]').first();
    await row.waitFor({ timeout: 30000 });
    a.seen.cardAmount = (await row.locator('[data-value-box] [data-value-amount]').first().innerText().catch(() => '')).trim();
    await row.locator('[data-row-name]').click();
    const reader = page.locator('[data-review-reader]');
    await reader.waitFor({ timeout: 20000 });
    const howBtn = reader.getByRole('button', { name: /How we got this number/ });
    if (await howBtn.count()) { await howBtn.first().click(); const howFull = (await reader.locator('[data-value-how]').first().innerText({ timeout: 10000 }).catch(() => '')).replace(/\s+/g, ' ').trim(); a.seen.howText = howFull.slice(0, 400); a.seen.howEquals = /=/.test(howFull); a.seen.parts = await reader.locator('[data-how-part]').count(); }
    await page.screenshot({ path: `${a.out}/shots/REQ-439_card_${a.viewport || 'vp'}.png` }).catch(() => {});
    await reader.getByRole('button', { name: 'Close' }).first().click().catch(() => {});
    await page.goto(page.url().split('#')[0], { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByRole('button', { name: 'Value across all runs', exact: true }).click({ timeout: 20000 }).catch(() => {});
    const all = page.locator('[data-value-all-panel]');
    if (await all.count() || await all.first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false)) {
      a.seen.all = (await all.locator('[data-value-total] [data-total-amount]').first().innerText().catch(() => '')).trim();
      a.seen.allText = (await all.innerText()).replace(/\s+/g, ' ').trim().slice(0, 300);
      await page.screenshot({ path: `${a.out}/shots/REQ-439_all_${a.viewport || 'vp'}.png` }).catch(() => {});
    }
    console.log('REQ-439 seen', JSON.stringify(a.seen));
  },
  async expect(page, a) {
    const c = checks(); const s = a.seen || {};
    c.ok(AMOUNT.test(s.run || ''), `run total not an amount: "${s.run}" (${s.runText})`);
    c.ok(/calculation|estimate/i.test(s.runText || ''), `run panel has no reviewed/provisional split: ${s.runText}`);
    c.ok(AMOUNT.test(s.all || ''), `all-runs total not an amount: "${s.all}" (${s.allText})`);
    c.ok(s.parts > 0 && /×/.test(s.howText || '') && s.howEquals, `How we got this number has no parts x inputs = amount: ${s.howText}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
