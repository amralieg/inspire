// REQ-427: the Review page shows, for every use case (in its reader, REQ-511 moved the card there; the compact row has no asset line), App, Dashboard, Lakebase and Genie Agent as Yes or No. Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const LABELS = ['app', 'dashboard', 'lakebase', 'genie'];
export const spec = {
  id: 'REQ-427', title: 'Use case reader shows App, Dashboard, Lakebase, Genie as Yes/No', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 }); await page.waitForTimeout(4000);
    // REQ-511: the asset line is in the side reader, so open the first row's reader (a row click) before reading it.
    await page.locator('[data-use-case-row]').first().locator('[data-row-name]').click();
    await page.locator('[data-review-reader]').waitFor({ timeout: 30000 });
  },
  async expect(page) {
    // REQ-511 (decided): the asset line is in the reader (the full card opened from the row title), not in the compact list row.
    const c = checks();
    const title = await page.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label').catch(() => '');
    if (title) await page.getByText(title.replace(/^Select /, ''), { exact: true }).first().click().catch(() => {});
    const rows = page.locator('[data-use-case-assets]');
    if (!(await c.visible(rows, 'no use case row shows the asset line', 30000))) return c.failures;
    const n = await rows.count();
    for (let i = 0; i < n; i++) {
      const cells = rows.nth(i).locator('[data-asset]');
      c.ok(await cells.count() === 4, `row ${i}: ${await cells.count()} asset cells, expected 4`);
      for (const k of LABELS) {
        const t = (await rows.nth(i).locator(`[data-asset="${k}"]`).first().innerText().catch(() => '')).trim();
        c.ok(/: (Yes|No)$/.test(t), `row ${i}: ${k} cell reads "${t}"`);
      }
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
