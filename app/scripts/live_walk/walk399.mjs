// REQ-399: Explain fills the "Why it is flagged" block in place and the Genie side panel does not open.
// Usage: --genapp <built App URL> (a build whose Work page lists records with the Explain button).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-399', title: 'Explain answers in place, no Genie panel', needs: ['genapp'],
  route: () => '/',
  async steps(page, a) {
    await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('.card--table tbody .cell-t').first().click({ timeout: 45000 });
    await page.locator('dialog.drawer[open] .dr-act').first().waitFor({ timeout: 30000 });
    await page.getByRole('region', { name: 'Why it is flagged' }).getByRole('button', { name: 'Explain' }).click();
    await page.locator('dialog.drawer[open] [data-explained]').first().waitFor({ timeout: 120000 });
  },
  async expect(page) {
    const c = checks();
    c.ok((await page.locator('aside[aria-label="Ask Genie"]').count()) === 0, 'the Genie panel opened');
    c.ok((await page.locator('dialog.drawer[open] [data-explained]').first().innerText()).trim().length > 0, 'the Why block is empty after Explain');
    return c.failures;
  },
};
main(spec, import.meta.url);
