// REQ-790: the value wizard shows the run currency as a label only (no Currency picker). Usage: --session <finished run id> [--expect-currency EUR].
// Screenshots: shots/REQ-790_<viewport>.png (1440x900 and 1280x800).
import { checks, main } from './rowwalk.mjs';
const dlg = (page) => page.locator('[role=dialog]');

export const spec = {
  id: 'REQ-790', title: 'Value wizard shows the run currency as a label, no Currency picker', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    const rows = page.locator('[data-use-case-row]');
    if (!(await c.visible(rows.first(), `no use case rows for run ${a.session}`, 60000))) return c.failures;
    const btn = rows.first().getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
    if (!(await c.visible(btn, 'row 1 has no Calculate value / Edit value button'))) return c.failures;
    await btn.click();
    if (!(await c.visible(dlg(page), 'value dialog did not open'))) return c.failures;
    const label = dlg(page).locator('[data-run-currency]');
    c.ok(await label.count() > 0, 'no run currency label [data-run-currency]');
    const text = (await label.first().innerText().catch(() => '')).trim();
    console.log(`REQ-790 label: ${text}`);
    if (a['expect-currency']) c.ok(text.includes(a['expect-currency']), `label "${text}" lacks ${a['expect-currency']} (the SQL value)`);
    c.ok((await dlg(page).getByRole('combobox', { name: /Currency/i }).count()) === 0, 'value dialog has a Currency combobox');
    c.ok((await dlg(page).locator('select').count()) === 0, 'value dialog has a <select>');
    return c.failures;
  },
};
main(spec, import.meta.url);
