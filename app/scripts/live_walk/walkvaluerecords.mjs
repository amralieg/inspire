// C86-VALUE-RECORDS0: on Value > Data, the header's "Records counted" equals the row count the Data step reads for the table.
// Usage: --session <run id> --uc <use case title>.
import { checks, main } from './rowwalk.mjs';
const num = (s) => { const m = /\d[\d,]*/.exec(s || ''); return m ? Number(m[0].replace(/,/g, '')) : null; };
export const spec = {
  id: 'C86-VALUE-RECORDS0', title: 'Value > Data: Records counted matches the scope row count', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    // The open use case's own drawer: its "Calculate again" link (a calculated use case) or its Calculate value button; the list row's box sits under the drawer and cannot be clicked.
    const drawerBtn = page.locator('[data-value-calculate-again]');
    if (await drawerBtn.count()) await drawerBtn.first().click();
    else await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await page.locator('[role=dialog]').waitFor({ timeout: 20000 });
    await page.locator('[data-scope-facts]').waitFor({ timeout: 90000 });
    const all = page.locator('[data-scope-choice=all]');
    if (await all.count()) await all.first().click();
    await page.waitForTimeout(3000);
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    if (!(await c.visible(d.locator('[data-scope-facts]'), 'Data step scope facts not shown'))) return c.failures;
    const scopeRows = num(await d.locator('[data-scope-facts] p').first().innerText());
    const box = d.locator('[data-formula-box=volume] b');
    const headerRows = num(await box.first().innerText().catch(() => ''));
    c.ok(scopeRows !== null && scopeRows > 0, `no row count in the scope facts line (${scopeRows})`);
    c.ok(headerRows !== null && headerRows === scopeRows, `Records counted ${headerRows} does not match the scope row count ${scopeRows}`);
    console.log(`records header=${headerRows} scope=${scopeRows}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
