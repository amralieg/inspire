// c129w1 batch walk (REQ-1527): rows that a fresh install shows without a discovery session. One cell per viewport (1440x900, 1280x800), light theme.
// REQ-196 home boots; REQ-234 release label; REQ-110 nav has no Feedback or Reported issues; REQ-166 Start wizard step count. Other rows: c129/rows.json (NOT-WALKABLE with reason).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out; const tag = a.tag || 'v1.6.2-rc.9';
const res = results(out, { walk: 'c129w1', tag });
const browser = await launch();
const rows = [];
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const cell = async (id, fn) => {
    const m = mark(log); const r = { id, viewport, rag: 'PASS' };
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.rag = 'FAIL'; r.error = String(e.message).split('\n')[0].slice(0, 300); }
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) r.rag = 'FAIL';
    console.log(`${r.rag} ${id} ${viewport} ${r.error || ''} ${r.note || ''}`); res.rows.push(r); res.save();
  };
  await cell('REQ-196', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets_${viewport}.txt`, assets.join('\n'));
    const t = await page.locator('body').innerText();
    if (!(await page.getByRole('button', { name: 'Get Started' }).first().isVisible())) throw new Error('home did not render Get Started');
    return { note: `home rendered, ${t.length} chars, ${assets.length} assets` };
  });
  await cell('REQ-234', async () => {
    const t = await page.locator('body').innerText();
    const m = t.match(/v\d+\.\d+\.\d+-rc\.\d+/);
    if (!m) throw new Error('no release label on the home page');
    if (m[0] !== tag) throw new Error(`label ${m[0]} is not the installed tag ${tag}`);
    return { note: `label ${m[0]}` };
  });
  await cell('REQ-110', async () => {
    const t = await page.locator('body').innerText();
    const bad = ['Feedback', 'Reported issues'].filter((w) => t.includes(w));
    if (bad.length) throw new Error(`header or nav shows ${bad.join(', ')}`);
    return { note: 'no Feedback or Reported issues text on the home page and nav' };
  });
  await cell('REQ-166', async () => {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2500);
    const steps = await page.locator('[data-wiz-step]').evaluateAll((l) => l.map((e) => e.getAttribute('data-wiz-step')));
    if (!steps.length) throw new Error('no wizard step markers');
    return { steps, note: `step markers ${steps.join(',')}` };
  });
  await context.close();
}
await browser.close();
res.save();
process.exit(res.rows.some((r) => r.rag !== 'PASS') ? 1 : 0);
