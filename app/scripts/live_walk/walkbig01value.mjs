// REQ-BIG-01 live walk: Value dialog opens on Kinds of value and steps to Your data (the Data groups read) on a Review use case. Nothing is saved (Escape closes).
// Usage: --session <run id> [--viewport desktop|laptop]. Rows: BV01_kinds_of_value, BV02_your_data; PASS only with no console/page errors and no 4xx/5xx and no "Inline byte limit" text.
import { UC_SELECT } from './walkpick.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'walkbig01value', session });
const browser = await launch();
let red = 0;
for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const dlg = page.locator('[role=dialog]');
  const row = async (id, title, fn) => {
    const m = mark(log); const r = { id, title, viewport, failures: [] };
    try { await fn(r); } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 250)); }
    await settle(page, 1500);
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    const body = await page.locator('body').innerText().catch(() => '');
    if (/Inline byte limit|26214400/i.test(body)) r.failures.push('inline byte limit text on screen');
    Object.assign(r, since(log, m));
    r.rag = r.failures.length || r.consoleErrors.length || r.pageErrors.length || r.badResponses?.length ? 'FAIL' : 'PASS';
    if (r.rag !== 'PASS') red++;
    res.rows.push(r); res.save(); console.log(`${r.rag} ${id} ${viewport} ${r.failures.join('|')}`);
  };
  await row('BV01_kinds_of_value', 'Value dialog opens on Kinds of value', async (r) => {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    r.clicked = 'Calculate value / Edit value';
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await dlg.first().waitFor({ state: 'visible', timeout: 20000 }); await settle(page, 3000);
    r.dialog = (await dlg.first().getAttribute('aria-label').catch(() => '')) || (await dlg.first().innerText()).slice(0, 80).replace(/\s+/g, ' ');
  });
  await row('BV02_your_data', 'Next step, Your data (Data groups read), loads without the inline limit error', async (r) => {
    r.clicked = 'Next';
    await dlg.getByRole('button', { name: 'Next', exact: true }).first().click(); await settle(page, 6000);
    r.text = (await dlg.first().innerText()).slice(0, 200).replace(/\s+/g, ' ');
  });
  await page.keyboard.press('Escape');
}
res.save(); await browser.close();
process.exit(red ? 1 : 0);
