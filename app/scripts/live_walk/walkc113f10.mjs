// c113f10r2: REQ-137 (Permission Required dialog with GRANT SQL), REQ-142 (build wizard in folding sections), REQ-143 (Build progress overlays the page).
// Usage: --session <id> [--uc <use case id>]. Read-only: it opens pages and dialogs, starts no build. One screenshot per row and viewport: shots/<REQ>_<viewport>.png.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'c113f10r2', session });
const browser = await launch();
let red = 0;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  const vp = viewport === 'desktop' ? '1440x900' : '1280x800';
  const row = async (id, fn) => {
    const m = mark(log); const r = { id, viewport: vp, notes: [] }; const fails = [];
    r.fail = (w) => fails.push(w);
    try { await fn(r); } catch (e) { fails.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
    await settle(page, 1000);
    r.shot = `shots/${id}_${vp}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, since(log, m));
    delete r.fail;
    r.failures = fails;
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = fails.length || dirty ? 'FAIL' : 'PASS';
    if (r.rag === 'FAIL') red++;
    res.rows.push(r); res.save();
    note(`${r.rag} ${id} ${vp} ${fails.join(' | ')} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  };

  // Served asset hash
  await page.goto(`${APP}/#/build/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  note(`ASSETS ${vp} ${assets.join(' ')}`);
  res.meta = { ...(res.meta || {}), assets };

  // REQ-143: the Build progress panel overlays the page; the page content is not pushed to the side.
  await row('REQ-143', async (r) => {
    await page.goto(`${APP}/#/build/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const btn = page.locator('[data-progress-show]').first();
    await btn.waitFor({ state: 'visible', timeout: 30000 });
    const mainBox = async () => page.evaluate(() => {
      const el = document.querySelector('main') || document.body; const b = el.getBoundingClientRect();
      return { x: Math.round(b.x), w: Math.round(b.width), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    });
    const before = await mainBox();
    r.notes.push(`before ${JSON.stringify(before)}`);
    if ((await btn.innerText()).match(/Hide/)) { r.notes.push('panel already open'); } else await btn.click();
    await settle(page, 2500);
    const panel = page.locator('[data-progress-panel]').first();
    await panel.waitFor({ state: 'visible', timeout: 15000 });
    const after = await mainBox();
    const pb = await panel.boundingBox();
    const pos = await panel.evaluate((e) => { let n = e; while (n && n !== document.body) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'absolute') return p; n = n.parentElement; } return 'static'; });
    r.notes.push(`after ${JSON.stringify(after)} panel ${JSON.stringify(pb)} position ${pos}`);
    if (Math.abs(after.w - before.w) > 4 || Math.abs(after.x - before.x) > 4) r.fail(`page content moved or narrowed when the panel opened (width ${before.w} to ${after.w})`);
    if (pos !== 'fixed' && pos !== 'absolute') r.fail(`progress panel is ${pos}, not overlaying`);
    if (after.sw > after.cw + 2) r.fail('horizontal scroll with the panel open');
    await page.screenshot({ path: `${out}/shots/REQ-143_open_${vp}.png` }).catch(() => {});
    await page.keyboard.press('Escape'); await settle(page, 1500);
    if (await panel.isVisible().catch(() => false)) r.fail('Escape did not close the panel');
  });

  // REQ-142: the build wizard is one list of folding sections; the first is open; Next folds it and opens the next.
  await row('REQ-142', async (r) => {
    await page.goto(`${APP}/#/build/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const start = page.getByRole('button', { name: /Add or change features/i }).first();
    if (!(await start.count())) { r.fail('no Add or change features button on the Build page'); return; }
    await start.click(); await settle(page, 5000);
    const dlg = page.locator('[data-implement-overlay], [role=dialog]:visible').last();
    if (!(await dlg.count())) { r.fail('no wizard dialog opened'); return; }
    const secs = () => dlg.evaluate((d) => [...d.querySelectorAll('[aria-expanded]')].map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40), open: e.getAttribute('aria-expanded') })));
    const all = dlg.getByRole('button', { name: /Open all settings/i }).first();
    if (await all.count()) { await all.click(); await settle(page, 4000); r.notes.push('clicked Open all settings'); }
    const sections = await secs();
    r.notes.push(`sections ${JSON.stringify(sections)}`);
    r.notes.push(`wizard text: ${(await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 1500)}`);
    const pills = await dlg.locator('ol li').count();
    r.notes.push(`ordered-list items ${pills}`);
    if (!sections.length) r.fail('wizard has no folding sections (no aria-expanded control)');
    else if (sections[0].open !== 'true') r.fail('first section is not unfolded');
    await page.screenshot({ path: `${out}/shots/REQ-142_open_${vp}.png` }).catch(() => {});
    const next = dlg.getByRole('button', { name: /^Next/ }).first();
    if (await next.count()) {
      for (let k = 0; k < 20 && (await next.isDisabled()); k++) await settle(page, 1000);
      await next.click(); await settle(page, 2500);
      r.notes.push(`after Next: ${JSON.stringify(await secs())}`);
    } else r.notes.push('no Next button');
  });

  // REQ-137: a permission refusal opens the Permission Required dialog with the GRANT SQL and Copy.
  await row('REQ-137', async (r) => {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    const cands = ['main.default.nothing', 'amr_ali_cat._inspire_fw2.nothing', 'amr_ali_cat.c98_hz32r7_fx.nothing'];
    const probe = await page.evaluate(async ({ wh, cands }) => {
      const o = {};
      for (const table of cands) {
        const r = await fetch(`/api/inspire/implement/group-counts?warehouse_id=${encodeURIComponent(wh)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ table, columns: ['x'], filters: [], window: {} }) });
        let b = null; try { b = await r.json(); } catch { /* none */ }
        o[table] = { status: r.status, keys: b ? Object.keys(b) : null, permissions: Array.isArray(b?.permissions) ? JSON.stringify(b.permissions).slice(0, 300) : null, err: String(b?.error || '').slice(0, 80) };
      }
      return o;
    }, { wh: a.warehouse || '', cands });
    r.notes.push(`api probe ${JSON.stringify(probe)}`);
    r.fail('probe only: no UI path to the dialog driven yet');
  });
  await ctx.context?.close?.();
}
await browser.close();
res.save();
note(red ? `RED ${red}` : 'GREEN');
process.exit(0);
