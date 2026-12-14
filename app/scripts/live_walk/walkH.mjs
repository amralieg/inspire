// Read-only live walk for REQ-608 (UI flow probe), REQ-620 (documents, no Generate press), REQ-616 (control + response sweep).
// Never presses Generate/Start/Delete/Save. Rows: <REQ>_<viewport>; shots named by REQ id.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { PROBE } from './walkH_probe.mjs';

const a = args(); const out = a.out;
const res = results(out, { walk: 'walkH' });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (p) => p.locator('body').innerText();
const SAFE = /^(next|back|previous|cancel|close|expand|collapse|overview|use cases?|documents?|work|home|get started|start new discovery|settings|history|help|filters?|select all|review|monitor)\b/i;
const DANGER = /(delete|remove|generate|start discovery|launch|^start$|save|submit|deploy|publish|reset|clear|stop|cancel run|unmerge|merge|mark|install|sign out|logout)/i;

async function probe(page) { try { return JSON.parse(await page.evaluate(PROBE)); } catch (e) { return { error: e.message.slice(0, 100) }; } }
const probeBad = (p) => p.error ? ['probe error'] : [
  p.hiddenChoices?.length && `hiddenChoices ${p.hiddenChoices.length}`, p.plainChoices?.length && `plainChoices ${p.plainChoices.length}`,
  (p.primaries?.length ?? 0) > 1 && `primaries ${p.primaries.length}`, p.smallTargets?.length && `smallTargets ${p.smallTargets.length}`,
  p.lowContrast?.length && `lowContrast ${p.lowContrast.length}`].filter(Boolean);

async function newCtx(viewport) {
  const ctx = await openContext(browser, { viewport, theme: 'light' }); ctx.bodies = [];
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => { const u = new URL(r.url()); if (u.host === host && r.status() >= 400) ctx.bodies.push(`${r.status()} ${r.request().method()} ${u.pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
  return ctx;
}
async function row(ctx, id, fn) {
  const { page, log, viewport } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id: `${id}_${viewport}`, req: id, viewport }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); note(`${r.rag} ${r.id} ${r.error || ''} ${(r.why || []).join(';')} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
const clickables = (page) => page.evaluate(() => [...document.querySelectorAll('button, a[href], [role=tab], [role=button]')].filter((e) => e.offsetParent !== null)
  .map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean));

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await newCtx(viewport); const { page } = ctx;
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const homeControls = await clickables(page);
  writeFileSync(`${out}/home_controls_${viewport}.txt`, homeControls.join('\n'));
  const assetHash = await page.evaluate(() => [...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()).join(','));
  res.rows.push({ id: `ASSETS_${viewport}`, rag: 'INFO', assets: assetHash }); 

  // REQ-608: probe on home, Start page, wizard steps (Start, Path); dialog height and footer top constant across steps.
  await row(ctx, 'REQ-608', async () => {
    const shots = []; const why = [];
    const take = async (name) => { const p = await probe(page); shots.push({ name, ...p }); why.push(...probeBad(p).map((w) => `${name}: ${w}`)); };
    await take('home');
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000); await take('start');
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2500);
    await page.getByLabel('Business Name', { exact: true }).fill('walkH probe').catch(() => {});
    await take('wiz1');
    const nb = page.getByRole('button', { name: 'Next', exact: true });
    if (await nb.isEnabled().catch(() => false)) { await nb.click(); await settle(page, 2500); await take('wiz2'); }
    const w = shots.filter((s) => s.name.startsWith('wiz') && s.dialog);
    if (w.length > 1 && (w.some((s) => s.dialog.height !== w[0].dialog.height) || w.some((s) => s.footer?.top !== w[0].footer?.top))) why.push(`dialog height/footer top not constant: ${w.map((s) => `${s.dialog.height}/${s.footer?.top}`).join(' ')}`);
    writeFileSync(`${out}/REQ-608_probe_${viewport}.json`, JSON.stringify(shots, null, 1));
    await page.getByRole('button', { name: 'Cancel' }).first().click().catch(() => page.keyboard.press('Escape'));
    return { why, rag: why.length ? 'FAIL' : 'PASS', clicked: 'Get Started, Start New Discovery, Business Name fill, Next, Cancel', probeSummary: shots.map((s) => ({ n: s.name, h: s.hiddenChoices?.length, p: s.plainChoices?.length, pri: s.primaries?.length, sm: s.smallTargets?.length, lc: s.lowContrast?.length })) };
  });

  // REQ-620: find a finished session, select all use cases, open the documents panel; do NOT press Generate.
  if (!a.only) await row(ctx, 'REQ-620', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href*="review"], a[href*="monitor"]')].map((e) => e.getAttribute('href')));
    let sess = (hrefs.map((h) => /#\/(?:review|monitor)\/([^/?#]+)/.exec(h)?.[1]).find(Boolean)) || '';
    if (!sess) {
      await page.getByRole('button', { name: 'Get Started' }).first().click().catch(() => {}); await settle(page, 3000);
      const h2 = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((e) => e.getAttribute('href')));
      sess = (h2.map((h) => /#\/(?:review|monitor)\/([^/?#]+)/.exec(h)?.[1]).find(Boolean)) || '';
    }
    if (!sess) {
      await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      await page.getByRole('button', { name: /LiveWalk.*Finished|^LiveWalk/ }).first().click().catch(async () => { await page.getByText('LiveWalk', { exact: false }).first().click(); });
      await settle(page, 4000); sess = (/#\/(?:review|monitor)\/([^/?#]+)/.exec(page.url()) || [])[1] || '';
    }
    if (!sess) return { rag: 'BLOCKED', why: ['no finished session link found on Home/Start; controls: ' + (await clickables(page)).slice(0, 25).join(' | ')] };
    await page.goto(`${APP}/#/review/${sess}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    const boxes = page.getByRole('checkbox', { name: /^Select / });
    await boxes.first().waitFor({ state: 'visible', timeout: 60000 });
    const all = page.getByRole('checkbox', { name: /^Select all/i });
    if (await all.count()) await all.first().check().catch(() => {}); 
    await page.getByRole('tab', { name: /^Overview/ }).first().click().catch(() => {}); await settle(page, 2000);
    const ctl = await clickables(page);
    const docBtn = page.getByRole('button', { name: /generate|documents?|export/i }).first();
    const opened = await docBtn.count() ? (await docBtn.click().then(() => true).catch(() => false)) : false; await settle(page, 2000);
    const body = (await text(page)).slice(0, 1500);
    const kinds = ['PowerPoint|PPTX', 'Infographic', 'PDF', 'Excel|XLSX'].map((k) => [k, new RegExp(k, 'i').test(body)]);
    const files = await page.evaluate(() => [...document.querySelectorAll('a[download], a[href*="download"], a[href*=".pptx"], a[href*=".pdf"], a[href*=".xlsx"]')].map((e) => e.getAttribute('href') || '').slice(0, 10));
    globalThis.__sess = sess; return { session: sess, opened, kinds, existingFileLinks: files, controls: ctl.slice(0, 40), rag: 'AMBER', why: ['Generate NOT pressed (read-only walk); 4 files not produced here'] };
  });

  // REQ-616: sweep every nav/tab control of Home, Start, Review and Monitor; click non-destructive ones; record every response.
  if (!a.only) await row(ctx, 'REQ-616', async () => {
    const clicked = []; const skipped = []; const why = [];
    for (const route of ['#/home', '#/start', '#/review', '#/monitor', '#/work', ...(globalThis.__sess ? [`#/review/${globalThis.__sess}`, `#/monitor/${globalThis.__sess}`] : [])]) {
      await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 2500);
      const names = [...new Set(await clickables(page))];
      for (const n of names) {
        if (DANGER.test(n)) { skipped.push(`${route}:${n}`); continue; }
        const el = page.getByRole('button', { name: n, exact: true }).or(page.getByRole('tab', { name: n, exact: true })).or(page.getByRole('link', { name: n, exact: true })).first();
        try { await el.click({ timeout: 4000 }); clicked.push(`${route}:${n}`); await settle(page, 700); if (!page.url().includes(route.slice(1))) await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded' }); await page.keyboard.press('Escape').catch(() => {}); }
        catch (e) { why.push(`unclickable ${route}:${n}`); }
      }
    }
    return { clicked: clicked.length, clickedList: clicked.slice(0, 80), skippedUnsafe: skipped.length, skippedList: skipped.slice(0, 80), why, rag: why.length ? 'AMBER' : 'PASS' };
  });
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
