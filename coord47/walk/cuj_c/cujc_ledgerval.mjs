// WS-LEDGER 49.5 rows REQ-594g (--phase value) and REQ-594k (--phase saved). READ ONLY: never presses Accept and save, Save, Keep, Build,
// Generate, Request Access or any grant; never types an email. The value dialog is closed with Escape; every non-GET /api call is logged per row.
// Args: --phase value|saved --name <run name> [--names a,b for saved] --vp desktop,laptop,phone
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args(); const out = a.out; const PHASE = a.phase || 'value'; const NAME = a.name || 'c47c_run1';
const res = results(out, { walk: 'cujc_ledgerval_' + PHASE, run: NAME });
const browser = await launch();
const vps = !a.vp || a.vp === 'all' ? Object.keys(VIEWPORTS) : a.vp.split(',');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const FORBIDDEN = /(Accept and save|^Save|Keep this number|manually|Build|Generate|Request|Grant|Rebuild|Uninstall|Delete|Send)/i;
const safeClick = async (loc) => {
  const n = (await loc.innerText().catch(() => '')).trim() || (await loc.getAttribute('aria-label').catch(() => '')) || '';
  if (FORBIDDEN.test(n)) throw new Error(`refused to press "${n}"`);
  await loc.click();
};
async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const n0 = ctx.writes.length; const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 600);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.nonGetCalls = ctx.writes.slice(n0);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} ${JSON.stringify(r.facts || r.detail || '').slice(0, 260)} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length} writes=${r.nonGetCalls.length}`);
  return r;
}
async function openRun(ctx, name) {
  const { page } = ctx;
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  const sm = page.getByRole('button', { name: /^Show \d+ more run/ });
  const open = page.getByRole('button', { name: `Open run ${name}` });
  await open.or(sm).first().waitFor({ timeout: 240000 });
  if (!(await open.count())) { await sm.click(); await settle(page, 1500); }
  await open.first().click({ timeout: 10000 });
  await page.getByRole('checkbox', { name: /^Select (?!all)/ }).first().waitFor({ state: 'attached', timeout: 180000 });
  await settle(page, 1500);
}
const dlgText = (page) => page.locator('[role=dialog]').last().innerText().catch(() => '');
// chart signature: bar widths, curve paths, total, payback: what moves when an input changes
const sig = (page) => page.evaluate(() => ({
  bars: [...document.querySelectorAll('[role=dialog] [data-chart-kind] span[style], [role=dialog] [data-projection-chart] span[style]')].map((e) => e.style.height || e.style.width).filter(Boolean).join('|'),
  curves: [...document.querySelectorAll('path[data-curve]')].map((e) => e.getAttribute('d')).join('|'),
  total: [...document.querySelectorAll('[data-value-total]')].map((e) => e.textContent.trim()).join('|'),
  payback: [...document.querySelectorAll('[data-payback]')].map((e) => e.textContent.trim()).join('|'),
  formula: (document.querySelector('[role=dialog] [data-formula-bar], [role=dialog] [aria-label*=ormula]') || {}).innerText || '',
}));
const chartFacts = (page) => page.evaluate(() => {
  const d = document.querySelector('[role=dialog]') || document;
  const q = (s) => [...d.querySelectorAll(s)];
  const kinds = q('[data-chart-kind]').map((e) => e.dataset.chartKind);
  const trans = q('[data-chart-kind] *, [data-chart-bar] *, [data-projection-bar], path[data-curve]').filter((e) => { const c = getComputedStyle(e); return parseFloat(c.transitionDuration) > 0 || (c.animationName && c.animationName !== 'none'); }).length;
  return { kinds, bars: q('[data-chart-bar]').length, projectionBars: q('[data-projection-bar]').length, curves: q('path[data-curve]').length, svgs: q('svg[role=img]').length, kindIcons: q('[data-kind-icon]').length,
    ragDots: q('[data-rag-dot]').map((e) => e.dataset.ragDot), ragTotals: q('[data-value-total]').map((e) => e.dataset.rag), payback: q('[data-payback]').map((e) => e.dataset.rag), dataShare: q('[data-data-share]').map((e) => e.dataset.dataShare), transitioning: trans, animateClass: q('.tab-panel-enter,[class*=animate-]').length };
});

async function valueCell(ctx) {
  const { page } = ctx; const pages = [];
  await row(ctx, 'V594g_open', 'Home > Get Started > open run > open the value dialog (Calculate value, or Edit > Recalculate), nothing saved', async () => {
    await openRun(ctx, NAME);
    const calc = page.locator('[data-value-calculate]').first();
    let how = 'calculate-button';
    if (await calc.count()) { await calc.scrollIntoViewIfNeeded().catch(() => {}); await safeClick(calc); } else {
      how = 'edit-recalculate';
      const ed = page.locator('[data-value-edit]').first(); if (!(await ed.count())) throw new Error('no Calculate value and no Edit value button on the Review list');
      await ed.scrollIntoViewIfNeeded().catch(() => {}); await ed.click(); await settle(page, 600);
      await safeClick(page.getByRole('button', { name: 'Recalculate', exact: true }).first());
    }
    await page.getByRole('dialog').first().waitFor({ timeout: 60000 });
    return { detail: how, rag: 'PASS' };
  });
  if (!(await page.getByRole('dialog').count())) return;
  await row(ctx, 'V594g_pages', 'Step the dialog with Next only, up to Accept and save (never pressed); chart facts on each page', async () => {
    const seen = [];
    for (let s = 0; s < 9; s++) {
      await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 240000 }).catch(() => {});
      await page.getByText(/Calculating\.\.\./).first().waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      await settle(page, 1200);
      const txt = await dlgText(page); const cf = await chartFacts(page);
      const step = (txt.match(/Step \d[^\n]*/) || [`s${s}`])[0];
      writeFileSync(`${out}/V594g_p${s}_${ctx.viewport}_${ctx.theme}.txt`, txt.slice(0, 5000));
      await page.screenshot({ path: `${out}/shots/V594g_p${s}_${ctx.viewport}_${ctx.theme}.png` }).catch(() => {});
      seen.push({ s, step, ...cf, inputs: await page.locator('[role=dialog] input[type=range], [role=dialog] input[type=number]').count(), isLast: !!(await page.getByRole('button', { name: 'Accept and save' }).count()) });
      pages.push(seen[seen.length - 1]);
      if (seen[seen.length - 1].isLast) break;
      const next = page.getByRole('dialog').getByRole('button', { name: 'Next', exact: true });
      if (!(await next.count()) || (await next.isDisabled())) { seen[seen.length - 1].stopped = 'Next missing or disabled'; break; }
      await safeClick(next);
    }
    const anyCharts = seen.some((p) => p.kinds.length);
    return { facts: { pages: seen }, rag: seen.length && anyCharts ? 'PASS' : 'AMBER', cause: anyCharts ? undefined : 'no data-chart-kind on any dialog page reached' };
  });
  await row(ctx, 'V594g_charts', 'Charts, icons, curves, RAG dots, motion CSS present on the last page reached (ValueCharts.jsx:27; r594_valueDialog.ui.test.mjs:82)', async () => {
    const f = await chartFacts(page);
    const ok = f.kinds.length && f.ragDots.length && f.transitioning > 0;
    return { facts: f, rag: ok ? 'PASS' : 'AMBER', cause: ok ? undefined : 'a ValueCharts element is missing (kinds/ragDots/transition)' };
  });
  await row(ctx, 'V594g_motion', 'Input change moves a graph: nudge a range/number input on a page that shows charts, compare signature', async () => {
    const tried = [];
    for (let s = 0; s < 9; s++) {
      const inp = page.locator('[role=dialog] input[type=range], [role=dialog] input[type=number]').first();
      const hasChart = await page.locator('[role=dialog] [data-chart-kind]').count();
      if (hasChart && await inp.count() && await inp.isVisible()) {
        const before = await sig(page); await inp.focus();
        for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(500); await page.getByText(/Calculating\.\.\./).first().waitFor({ state: 'detached', timeout: 90000 }).catch(() => {}); await page.waitForTimeout(1500);
        const after = await sig(page); const moved = JSON.stringify(before) !== JSON.stringify(after);
        await page.screenshot({ path: `${out}/shots/V594g_motion_after_${ctx.viewport}_${ctx.theme}.png` }).catch(() => {});
        return { facts: { before, after, moved, tried }, rag: moved ? 'PASS' : 'AMBER', cause: moved ? undefined : 'signature did not change after nudging an input' };
      }
      tried.push(`p${s}: chart=${hasChart} inputs=${await inp.count()}`);
      const back = page.getByRole('dialog').getByRole('button', { name: 'Back', exact: true });
      if (!(await back.count())) break; await back.click(); await settle(page, 1500);
    }
    return { facts: { tried }, rag: 'AMBER', cause: 'no page with both a chart and a range/number input was reached' };
  });
  await row(ctx, 'V594g_close', 'Escape closes the dialog; nothing saved (no non-GET calls but previews)', async () => {
    await page.keyboard.press('Escape'); await settle(page, 1000);
    if (await page.getByRole('dialog').count()) { const c = page.getByRole('dialog').getByRole('button', { name: /^(Close|Cancel)/ }); if (await c.count()) await c.first().click(); await settle(page, 600); }
    const still = await page.getByRole('dialog').count();
    return { facts: { dialogsLeft: still }, rag: still ? 'AMBER' : 'PASS', cause: still ? 'Escape did not close the dialog (a confirm may be open)' : undefined };
  });
}

async function savedCell(ctx) {
  const { page } = ctx;
  for (const nm of (a.names ? a.names.split(',') : [NAME])) {
    const tag = nm.replace(/\W+/g, '_').slice(0, 14);
    const probe = () => page.evaluate(() => ({ boxes: [...document.querySelectorAll('[data-consultant-saved]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim()), valueBoxes: document.querySelectorAll('[data-value-box]').length, url: location.pathname }));
    await row(ctx, `K594k_results_${tag}`, `Results Overview of "${nm}": consultant cost saved box ([data-consultant-saved])`, async () => {
      await openRun(ctx, nm);
      await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 3000);
      let f = await probe();
      if (!f.boxes.length) { await page.locator('[data-overview-panel]').first().click().catch(() => {}); await settle(page, 2500); f = await probe(); }
      f.panels = await page.locator('[data-overview-panel]').evaluateAll((l) => l.map((x) => x.dataset.overviewPanel));
      for (const id of f.panels) { if (f.boxes.length) break; await page.locator(`[data-overview-panel=${id}]`).click().catch(() => {}); await settle(page, 2000); const g = await probe(); if (g.boxes.length) { f.boxes = g.boxes; f.foundOnPanel = id; } }
      writeFileSync(`${out}/results_${tag}_${ctx.viewport}_${ctx.theme}.txt`, (await page.locator('body').innerText()).slice(0, 6000));
      return { facts: f, rag: f.boxes.length ? 'PASS' : 'FAIL', cause: f.boxes.length ? undefined : 'no [data-consultant-saved] on Results Overview (ValueTotalsPanel.jsx:237 hides it when counts/amount is 0 or the Settings tick is off)' };
    });
    await row(ctx, `K594k_monitor_${tag}`, `Monitor (step 01) of "${nm}": consultant cost saved box`, async () => {
      await page.getByRole('button', { name: /^01\b/ }).click(); await settle(page, 5000);
      const f = await probe();
      writeFileSync(`${out}/monitor_${tag}_${ctx.viewport}_${ctx.theme}.txt`, (await page.locator('body').innerText()).slice(0, 6000));
      const open = page.locator('[data-consultant-open]').first();
      if (await open.count()) { await open.click(); await settle(page, 600); f.hours = await page.locator('[data-consultant-saved]').first().innerText().catch(() => ''); }
      return { facts: f, rag: f.boxes.length ? 'PASS' : 'FAIL', cause: f.boxes.length ? undefined : 'no [data-consultant-saved] on Monitor (MonitorPage.jsx:639)' };
    });
    if (ctx.viewport !== 'desktop' || ctx.theme !== 'light') continue;
    await row(ctx, `K594k_docs_${tag}`, `Documents panel of "${nm}": download existing files with the Download buttons (not regenerated)`, async () => {
      await openRun(ctx, nm);
      await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
      await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
      const files = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
      const got = [];
      for (const f of files.filter((n) => /\.(xlsx|pptx|pdf|docx|html)$/i.test(n)).slice(0, 8)) {
        const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${f}`, exact: true }).first().click()]);
        const p = `${out}/dl_${tag}_${f.replace(/[^\w.-]/g, '_')}`; await d.saveAs(p); got.push(p.replace(out + '/', ''));
      }
      return { facts: { files, got }, rag: files.length ? 'PASS' : 'AMBER', cause: files.length ? undefined : 'no documents listed for this run' };
    });
  }
}

for (const viewport of vps) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.writes = [];
  ctx.page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && !['GET', 'OPTIONS', 'HEAD'].includes(r.method())) ctx.writes.push(`${r.method()} ${u.pathname}`); });
  try { await (PHASE === 'value' ? valueCell : savedCell)(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
