// REQ-313: a data-access refusal opens the one Permission Required dialog: Request access first, the SQL under Advanced with "pass it on to your Databricks admin".
// Read-only: opens Launch, ticks a catalog the App cannot read (or uses the partial-catalog button), never starts a run.
// Usage: [--catalog C (a catalog go/inspire cannot read; default: the first one the page flags)]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R313_access_dialog', title: 'Access refusal opens one dialog: Request access first, SQL under Advanced', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await settle(3000);
    const col = page.locator('div:has(> div > span:text-is("Catalogs"))').first();
    const boxes = col.getByRole('checkbox');
    const n = await boxes.count();
    console.log('CATALOG_BOXES', n);
    for (let i = 0; i < n; i++) {
      const box = boxes.nth(i);
      const name = (await box.locator('xpath=ancestor::*[self::label or self::li or self::div][1]').innerText().catch(() => '')).trim().split('\n')[0];
      if (a.catalog && name !== a.catalog) continue;
      await box.check({ force: true }).catch(() => {}); await settle(1500);
      if (await page.locator('[data-inspire-access-help],[data-catalog-partial]').count()) { console.log('FLAGGED', name); break; }
      await box.uncheck({ force: true }).catch(() => {});
    }
    const partial = page.getByRole('button', { name: 'Show the missing grant' }).first();
    if (await partial.count()) { await partial.click(); await settle(2500); }
  },
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    if (await dlg.count()) {
      const text = await dlg.innerText();
      console.log('DIALOG', text.replace(/\s+/g, ' ').slice(0, 600));
      c.ok(/Request access/i.test(text), 'dialog has no Request access action');
      c.ok(/Advanced/i.test(text), 'dialog has no Advanced section');
      const adv = dlg.getByText(/Advanced/i).first();
      if (await adv.count()) { await adv.click().catch(() => {}); await page.waitForTimeout(800); }
      const after = await dlg.innerText();
      c.ok(/GRANT /i.test(after), 'SQL (GRANT ...) not shown under Advanced');
      c.ok(/pass it on to your Databricks admin/i.test(after), 'instruction line to send it to the admin is missing');
      const first = await dlg.evaluate((d) => { const r = [...d.querySelectorAll('button')].map((b) => b.innerText.trim()); return r; });
      console.log('BUTTONS', first.join(' | '));
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
