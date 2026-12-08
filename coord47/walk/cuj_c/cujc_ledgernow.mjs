// WS-LEDGER rows: REQ-017 (Build tab congestion, --phase build), REQ-511 (Review page vs A2/A6 test contract, --phase review),
// REQ-076/631 (download existing docs, --phase docs). Journey: Home > Get Started > Open run. Read only: never builds, never generates.
// Args: --phase build|review|docs --name <run name> --vp desktop,laptop,phone
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args(); const out = a.out; const PHASE = a.phase; const NAME = a.name || 'c47c_run1';
const res = results(out, { walk: 'cujc_ledgernow_' + PHASE, run: NAME });
const browser = await launch();
const vps = !a.vp || a.vp === 'all' ? Object.keys(VIEWPORTS) : a.vp.split(',');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length; const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  if (ctx.beforeShot) await ctx.beforeShot();
  await settle(page, 600);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} ${JSON.stringify(r.facts || r.detail || '').slice(0, 300)} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
const body = (page) => page.locator('body').innerText();
const overlaps = (page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const top = (e) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), vw - 1), Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)); return t && (e.contains(t) || t.contains(e)); };
  const els = [...document.querySelectorAll('button, a[href], input[type=checkbox], [role=tab]')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0 && !e.closest('header, nav') && top(e));
  const nm = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 25);
  const bad = [];
  for (let i = 0; i < els.length; i++) {
    const A = els[i].getBoundingClientRect();
    if (A.right > vw + 1 && !els[i].closest('[style*="overflow"], .overflow-x-auto, .overflow-auto')) bad.push(`out:${nm(els[i])}`);
    for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const B = els[j].getBoundingClientRect();
      const w = Math.min(A.right, B.right) - Math.max(A.left, B.left); const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
      if (w > 2 && h > 2) bad.push(`${nm(els[i])} x ${nm(els[j])}`);
    }
  }
  return bad.slice(0, 8);
});
// text elements whose box is taller than 1.5 lines = wrapped; only leaf-ish elements with own text
const wraps = (page, scope) => page.evaluate((sel) => {
  const root = document.querySelector(sel) || document.body; let n = 0; const ex = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const e = t.parentElement; if (!e || !e.offsetParent || !t.textContent.trim() || /^(SCRIPT|STYLE)$/.test(e.tagName)) continue;
    const rg = document.createRange(); rg.selectNodeContents(t);
    const lines = new Set([...rg.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top / 4)));
    if (lines.size > 1) { n++; if (ex.length < 8) ex.push(`${t.textContent.trim().slice(0, 40)} (${lines.size} lines)`); }
  }
  return { wrapped: n, examples: ex };
}, scope || null);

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

async function buildCell(ctx) {
  const { page } = ctx;
  await row(ctx, 'L017_open', 'Home > Get Started > open run lands on Review', async () => { await openRun(ctx, NAME); return { detail: page.url().replace(APP, '') }; });
  await row(ctx, 'L017_build', 'REQ-017 Build tab: overlaps, controls per card, line wraps, words', async () => {
    await page.getByRole('button', { name: /^04\b/ }).click();
    await page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first().waitFor({ timeout: 180000 });
    await settle(page, 2000);
    const f = await page.evaluate(() => {
      const vis = (e) => e.offsetParent && e.getBoundingClientRect().width > 0;
      const acts = [...document.querySelectorAll('[data-implement-actions]')].filter(vis);
      const cards = acts.map((x) => { let c = x; while (c.parentElement && c.parentElement.querySelectorAll('[data-implement-actions]').length === 1 && c.parentElement !== document.body) c = c.parentElement; return c; });
      const per = cards.map((c) => ({ controls: [...c.querySelectorAll('button, a[href], input, select, textarea, [role=tab], [role=checkbox]')].filter(vis).length, words: c.innerText.trim().split(/\s+/).length }));
      const all = [...document.querySelectorAll('button, a[href], input, select, textarea, [role=tab], [role=checkbox]')].filter(vis).length;
      const main = document.querySelector('main') || document.body;
      return { actionRows: acts.length, perCard: per.slice(0, 12), maxControlsPerCard: Math.max(0, ...per.map((p) => p.controls)), pageControls: all, pageWords: main.innerText.trim().split(/\s+/).length, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth };
    });
    f.overlaps = await overlaps(page); f.wraps = await wraps(page, 'main');
    f.hScroll = f.scrollW > f.clientW + 1;
    writeFileSync(`${out}/build_${ctx.viewport}_${ctx.theme}.txt`, (await body(page)).slice(0, 6000));
    return { facts: f, rag: f.overlaps.length || f.hScroll ? 'FAIL' : 'PASS', cause: f.overlaps.length ? 'overlap' : f.hScroll ? 'horizontal scroll' : undefined };
  });
}

async function reviewCell(ctx) {
  const { page } = ctx;
  await row(ctx, 'L511_open', 'Home > Get Started > open run lands on Review list', async () => { await openRun(ctx, NAME); return { detail: page.url().replace(APP, '') }; });
  const list = page.getByRole('region', { name: 'Use case list' });
  ctx.beforeShot = () => list.locator('[data-use-case-row]').first().scrollIntoViewIfNeeded().catch(() => {});
  await row(ctx, 'L511_rows', 'REQ-511 rows: [data-use-case-row], name >=17px, no old cards', async () => {
    const f = await page.evaluate(() => {
      const L = document.querySelector('[role=region][aria-label="Use case list"], section[aria-label="Use case list"]');
      const rows = L ? [...L.querySelectorAll('[data-use-case-row]')] : [];
      const names = rows.slice(0, 5).map((r) => { const n = r.querySelector('[data-use-case-name], h3, h2, [class*=name]'); return n ? { t: n.innerText.trim().slice(0, 40), px: parseFloat(getComputedStyle(n).fontSize) } : null; });
      return { regionFound: !!L, rows: rows.length, nos: rows.slice(0, 3).map((r) => r.dataset.useCaseNo + '/' + r.dataset.useCaseId), names, oldCards: document.querySelectorAll('[data-use-case-card]').length };
    });
    return { facts: f, rag: f.regionFound && f.rows ? 'PASS' : 'FAIL', cause: f.rows ? undefined : 'no [data-use-case-row] in region "Use case list" (REQ-511 test 1)' };
  });
  await row(ctx, 'L511_columns', 'REQ-511 columns: tick|#|fav|name|Build MVP|Generate docs|score box|value box; sortable headers; no Domain/MVP column', async () => {
    const f = await page.evaluate(() => {
      const L = document.querySelector('[aria-label="Use case list"]'); if (!L) return { err: 'no region' };
      const r = L.querySelector('[data-use-case-row]'); if (!r) return { err: 'no row' };
      const x = (e) => (e ? Math.round(e.getBoundingClientRect().left) : null); const y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null);
      const btn = (re) => [...r.querySelectorAll('button')].find((b) => re.test((b.innerText || b.getAttribute('aria-label') || '')));
      const bm = btn(/Build MVP/i), gd = btn(/Generate docs/i), sc = r.querySelector('[data-score-box]'), vb = r.querySelector('[data-value-box], [data-value-calculate]');
      const heads = [...L.querySelectorAll('button[aria-sort]')].map((b) => b.innerText.trim() + '=' + b.getAttribute('aria-sort') + (b.offsetParent && b.getBoundingClientRect().width ? '' : '(hidden)'));
      return { buildX: x(bm), docsX: x(gd), scoreX: x(sc), valueX: x(vb), buildY: y(bm), scoreY: y(sc), valueY: y(vb), orderOk: !!(bm && gd && sc && vb) && Math.abs(x(bm) - x(gd)) <= 2 && y(bm) < y(gd) && Math.max(bm.getBoundingClientRect().right, gd.getBoundingClientRect().right) <= sc.getBoundingClientRect().left && sc.getBoundingClientRect().right <= vb.getBoundingClientRect().left, oneLine: Math.abs((bm.getBoundingClientRect().top + gd.getBoundingClientRect().bottom) / 2 - (sc.getBoundingClientRect().top + sc.getBoundingClientRect().bottom) / 2) <= sc.getBoundingClientRect().height / 2, heads, text: r.innerText.replace(/\s+/g, ' ').slice(0, 200) };
    });
    return { facts: f, rag: f.err ? 'FAIL' : f.orderOk && f.oneLine && f.heads?.length >= 5 ? 'PASS' : 'AMBER', cause: f.err || (!(f.orderOk && f.oneLine) ? 'column order/one line mismatch vs req511Review test 2' : f.heads?.length < 5 ? 'fewer than 5 aria-sort headers' : undefined) };
  });
  await row(ctx, 'L511_runbox', 'REQ-511 run box [data-run-box] region "This run" with run name + total value; no "Build next"', async () => {
    const f = await page.evaluate(() => ({ runBox: !!document.querySelector('[data-run-box]'), thisRunRegion: !!document.querySelector('[aria-label="This run"]'), total: !!document.querySelector('[data-run-total-value]'), buildNext: /Build next/i.test(document.body.innerText) }));
    return { facts: f, rag: f.runBox && f.total && !f.buildNext ? 'PASS' : 'FAIL', cause: f.runBox && f.total && !f.buildNext ? undefined : 'run box/total missing or Build next present (test 8)' };
  });
  await row(ctx, 'L511_layout', 'REQ-511 nothing overlaps, no sideways scroll, list not capped below 1300px', async () => {
    const ov = await overlaps(page);
    const f = await page.evaluate(() => {
      const L = document.querySelector('[aria-label="Use case list"]'); const vw = document.documentElement.clientWidth; const caps = [];
      for (let e = L; e && e !== document.documentElement; e = e.parentElement) { const mw = getComputedStyle(e).maxWidth; if (mw !== 'none') caps.push(mw); }
      return { vw, listW: L ? Math.round(L.getBoundingClientRect().width) : null, caps, scrollW: document.documentElement.scrollWidth };
    });
    f.overlaps = ov; f.hScroll = f.scrollW > f.vw + 1; f.wraps = await wraps(page, '[aria-label="Use case list"]');
    return { facts: f, rag: ov.length || f.hScroll ? 'FAIL' : 'PASS', cause: ov.length ? 'overlap' : f.hScroll ? 'sideways scroll' : undefined };
  });
  await row(ctx, 'L511_sort', 'REQ-511 Score header sorts both ways (aria-sort)', async () => {
    const h = list.getByRole('button', { name: /^Score/ }).first(); const vis = await h.isVisible(); if (!vis) return { facts: { scoreHeaderVisible: false }, rag: 'FAIL', cause: 'Score sort header is not visible at this width (REQ-512: every column sortable)' }; await h.click(); await settle(page, 500); const s1 = await h.getAttribute('aria-sort');
    await h.click(); await settle(page, 500); const s2 = await h.getAttribute('aria-sort');
    return { facts: { s1, s2 }, rag: s1 && s2 && s1 !== s2 ? 'PASS' : 'FAIL', cause: 'aria-sort did not flip' };
  });
  await row(ctx, 'L511_bulk', 'REQ-511/512 ticking 2 rows shows toolbar "Actions for the selected use cases" (Build MVP, Generate docs, Clear), no Calculate for all', async () => {
    const boxes = page.getByRole('checkbox', { name: /^Select (?!all)/ });
    await boxes.nth(0).check({ force: true }); await boxes.nth(1).check({ force: true }); await settle(page, 600);
    const tb = page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
    const names = await tb.getByRole('button').evaluateAll((l) => l.map((x) => x.innerText.trim())).catch(() => []);
    const ov = await overlaps(page);
    const f = { toolbar: await tb.count(), names, overlaps: ov };
    const clr = tb.getByRole('button', { name: /Clear/ }); if (await clr.count()) { await page.screenshot({ path: `${out}/shots/L511_bulk_${ctx.viewport}_${ctx.theme}.png` }); await clr.first().click(); await settle(page, 400); }
    f.afterClear = await tb.count();
    return { facts: f, rag: f.toolbar && !ov.length && !f.afterClear && names.some((n) => /Build MVP/.test(n)) && names.some((n) => /Generate docs/.test(n)) ? 'PASS' : 'FAIL', cause: 'bulk toolbar missing/incomplete' };
  });
  await row(ctx, 'L511_reader', 'REQ-511 row click opens reader [data-review-reader]; Close returns the list', async () => {
    const r = list.locator('[data-use-case-row]').first();
    await r.locator('[data-use-case-name], h3, h2').first().click({ timeout: 8000 }).catch(() => r.click({ position: { x: 150, y: 10 } }));
    await settle(page, 800); const open = await page.locator('[data-review-reader]').count();
    const f = { open }; if (open) { await page.screenshot({ path: `${out}/shots/L511_reader_open_${ctx.viewport}_${ctx.theme}.png` }); await page.locator('[data-review-reader]').getByRole('button', { name: /Close/ }).first().click().catch(() => {}); await settle(page, 500); f.closed = !(await page.locator('[data-review-reader]').count()); }
    return { facts: f, rag: open && f.closed ? 'PASS' : 'FAIL', cause: 'reader did not open/close' };
  });
}

async function docsCell(ctx) {
  const { page } = ctx;
  await row(ctx, 'LDOC_open', 'Home > Get Started > open run > Overview > Documents panel', async () => {
    await openRun(ctx, NAME);
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    const files = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    ctx.files = files; res.files = files;
    return { files, rag: files.length ? 'PASS' : 'AMBER', cause: files.length ? undefined : 'no documents listed: WAIT-CUJ-B' };
  });
  let i = 0;
  for (const name of (ctx.files || []).filter((n) => /\.(xlsx|pptx|pdf|png|svg|html|docx)$/i.test(n)).slice(0, 14)) {
    await row(ctx, `LDOC_dl${String(++i).padStart(2, '0')}`, `Download ${name} through the existing Download button`, async () => {
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${name}`, exact: true }).first().click()]);
      const p = `${out}/dl_${i}_${name.replace(/[^\w.-]/g, '_')}`; await d.saveAs(p); return { detail: p.replace(out + '/', '') };
    });
  }
}

for (const viewport of vps) for (const theme of THEMES) {
  if (PHASE === 'docs' && !(viewport === 'desktop' && theme === 'light')) continue;
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
  try { await (PHASE === 'build' ? buildCell : PHASE === 'review' ? reviewCell : docsCell)(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
