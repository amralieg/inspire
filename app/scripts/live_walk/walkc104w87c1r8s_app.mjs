// c104w87c1r8s: open the built MVP App itself at both viewports and record page text, KPIs, charts, empty-state lines (REQ-147 zero-result panel, REQ-204 reused App files).
// Usage: --mvp-url https://<mvp app>
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'c104w87c1r8s', phase: 'mvpapp' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const r = { id: `MVPAPP_${vp}`, steps: [] };
  try {
    await page.goto(a['mvp-url'], { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 12000);
    r.steps.push('opened the MVP App');
    await page.getByRole('button', { name: 'Screen', exact: true }).first().click().catch(async () => { await page.getByText('Screen', { exact: true }).first().click(); }); r.steps.push('clicked Screen'); await settle(page, 12000);
    r.shot = `shots/${r.id}.png`; await page.screenshot({ path: `${a.out}/${r.shot}`, fullPage: true }).catch(() => {});
    r.url = page.url(); r.title = await page.title();
    r.text = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 3500);
    r.charts = await page.locator('svg, canvas').count();
    r.pass = r.text.length > 200;
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.pass = false; }
  r.log = since(log, m); res.rows.push(r); res.save(); await context.close();
}
await browser.close(); res.save();
