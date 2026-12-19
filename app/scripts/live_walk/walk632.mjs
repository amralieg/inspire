// REQ-632: each Runs page row carries a Download menu with Catalog Excel, Strategy PDF and Strategy PowerPoint; one click makes the whole-run file with no dialog.
// Usage: no args. Opens Get Started, expands older runs, opens the first row's menu, reads the three items, clicks Catalog Excel and waits for the file download.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-632', title: 'Run-level Download menu: Catalog Excel, Strategy PDF, Strategy PowerPoint', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 });
    await page.waitForTimeout(6000);
    const more = page.getByRole('button', { name: /Show \d+ more run/ });
    if (await more.count()) await more.first().click().catch(() => {});
    await page.waitForTimeout(1500);
    a.rows = await page.locator('[data-run]:not([data-run="demo"]) [data-run-download]').count();
    const btn = page.locator('[data-run]:not([data-run="demo"]) [data-run-download] button[aria-haspopup="menu"]').first();
    await btn.click({ timeout: 20000 });
    await page.locator('[role=menu][aria-label="Download this run"]').waitFor({ timeout: 10000 });
    a.items = await page.locator('[data-run-download-kind]').evaluateAll((els) => els.map((e) => ({ kind: e.getAttribute('data-run-download-kind'), text: e.innerText.trim() })));
    console.log('MENU ' + JSON.stringify(a.items));
    const vp = page.viewportSize();
    await page.screenshot({ path: `${a.out}/shots/REQ-632_menu_${vp.width}x${vp.height}.png` });
    const dl = page.waitForEvent('download', { timeout: 120000 }).catch(() => null);
    await page.locator('[data-run-download-kind="xlsx"]').first().click();
    const d = await dl;
    a.file = d ? d.suggestedFilename() : '';
    console.log('DOWNLOAD ' + a.file);
    a.dialogOpen = (await page.locator('[role=dialog]').count()) > 0;
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.rows > 0, 'no run row carries a Download menu');
    c.ok(JSON.stringify((a.items || []).map((i) => i.kind)) === JSON.stringify(['xlsx', 'pdf', 'pptx']), `menu kinds are ${JSON.stringify(a.items)}`);
    c.ok(/Catalog/.test(a.items?.[0]?.text || '') && /Strategy.*PDF/.test(a.items?.[1]?.text || '') && /Strategy.*PowerPoint/.test(a.items?.[2]?.text || ''), 'menu labels differ from Catalog / Strategy PDF / Strategy PowerPoint');
    c.ok(/\.xlsx$/i.test(a.file || ''), `Catalog Excel click made no .xlsx download (got "${a.file}")`);
    c.ok(a.dialogOpen === false, 'a dialog opened on download');
    return c.failures;
  },
};
main(spec, import.meta.url);
