// Read-only walk P: served asset names, REQ-608 ui-flow probe (Home, Start), REQ-593a identity/Request Access surface. No run, no install.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { PROBE } from './walkH_probe.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'walkP', session }); const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx;
  const row = async (id, fn) => {
    const m = mark(log); const r = { id: `${id}_${vp}`, vp }; try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 1000); r.shot = `shots/${r.id}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); res.rows.push(r); res.save(); console.log(r.id, r.error || 'ok');
  };
  const probe = async () => { const j = await page.evaluate(PROBE); const s = JSON.stringify(j); return { probe: s.length > 3500 ? s.slice(0, 3500) : s }; };
  await row('REQ-608_home', async () => {
    await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((x) => /assets\//.test(x)));
    return { assets, ...(await probe()) };
  });
  await row('REQ-608_start', async () => {
    for (const n of [/Get started/i, /Start new discovery/i]) { await page.getByRole('button', { name: n }).or(page.getByRole('link', { name: n })).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 2500); }
    return { url: page.url(), text: (await page.locator('body').innerText()).slice(0, 800), ...(await probe()) };
  });
  await row('REQ-593a_start_text', async () => {
    const t = await page.locator('body').innerText();
    return { requestAccessVisible: /request access/i.test(t), identityText: (t.match(/[^\n]*(your (own )?(identity|access)|as you|permission)[^\n]*/gi) || []).slice(0, 6) };
  });
  await row('REQ-593a_catalog', async () => {
    const t = await page.getByText(/catalog/i).first().click({ timeout: 5000 }).then(() => 'clicked', () => 'none'); await settle(page, 3000);
    const b = await page.locator('body').innerText();
    return { catalogClick: t, requestAccessVisible: /request access/i.test(b), text: b.slice(0, 1200) };
  });
  await ctx.context.close();
}
await browser.close();
