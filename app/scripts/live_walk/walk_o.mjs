// REQ-515 read-only scenarios on a finished Discover session: run result (Monitoring board), discovered use cases (list, detail, filters), created value (totals), docs (list, view, download).
// Never presses Generate, Calculate, Start or Build. Args: --session <id> [--vps desktop,laptop]. Rows R515_<scenario>_<step>_<viewport>.
import { readFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const VPS = String(a.vps || 'desktop,laptop').split(',');
const res = results(out, { walk: 'walk_o', session });
const meta = { facts: {}, files: [] };
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const MAGIC = { pdf: [0x25, 0x50, 0x44, 0x46], zip: [0x50, 0x4b] };
const expectMagic = (n) => (/\.pdf$/i.test(n) ? 'pdf' : /\.(pptx|xlsx|docx)$/i.test(n) ? 'zip' : null);

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const rid = `${id}_${viewport}`;
  const r = { id: rid, title, viewport }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${rid}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  r.overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1).catch(() => null);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${rid} ${r.error || ''} ${(r.badResponses || []).join(',')} con=${r.consoleErrors.length}`);
  return r;
}

async function goReview(ctx, view) {
  const { page } = ctx;
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await visible(page.getByRole('checkbox', { name: /^Select / }), 60000);
}
const resetFilters = async (page) => { // Type chips are radios and filters persist across reloads: return to All Types, Active, cleared
  await page.locator('[data-type-filter]').first().click().catch(() => {});
  const clr = page.getByRole('button', { name: 'Clear', exact: true }).or(page.getByText('Clear', { exact: true })).first();
  if (await clr.isVisible().catch(() => false)) await clr.click().catch(() => {});
  await page.waitForTimeout(800);
};
const ucNames = (page) => page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, '')).filter((x) => !/^all\b/i.test(x)));

for (const vp of VPS) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
  const { page } = ctx;
  const f = {}; meta.facts[vp] = f;

  // ---- scenario: user run result (Monitoring board) ----
  await row(ctx, 'R515_run_board', 'Monitoring board of the finished run', async () => {
    await page.goto(`${APP}/#/monitor/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    await visible(page.getByRole('button', { name: 'Open in Review' }), 30000);
    const t = await text(page); f.board = t.slice(0, 1800);
    const completed = /Completed/.test(t); const banner = /no use cases/i.test(t);
    return { completed, noUseCaseBanner: banner, rag: completed && !banner ? 'PASS' : 'FAIL', error: completed ? (banner ? 'no-use-cases banner shown on a finished run' : undefined) : 'run not showing Completed' };
  });
  await row(ctx, 'R515_run_open_review', 'Open in Review from the board lands on the use cases', async () => {
    await page.getByRole('button', { name: 'Open in Review' }).first().click(); await settle(page, 4000);
    await visible(page.getByRole('checkbox', { name: /^Select / }), 60000);
    f.boardCount = (await ucNames(page)).length;
  });

  // ---- scenario: discovered use cases ----
  let names = [];
  await row(ctx, 'R515_uc_list', 'Review: use case list', async () => {
    await goReview(ctx); names = await ucNames(page); f.ucCount = names.length; f.ucFirst = names.slice(0, 5);
    f.listText = (await text(page)).slice(0, 1500);
    return { count: names.length, rag: names.length ? 'PASS' : 'FAIL', error: names.length ? undefined : 'empty list' };
  });
  await row(ctx, 'R515_uc_detail', 'Review: use case detail opens', async () => {
    await page.getByText(names[0], { exact: true }).locator('visible=true').first().click(); await settle(page, 3000);
    f.detailText = (await text(page)).slice(0, 2500);
  });
  await page.keyboard.press('Escape').catch(() => {});
  await row(ctx, 'R515_uc_filter_search', 'Filter: search narrows and clears', async () => {
    await goReview(ctx);
    const term = names[0].split(/\s+/).find((w) => w.length > 4) || names[0].slice(0, 5);
    const box = page.getByLabel('Search use cases'); await box.fill(term); await settle(page, 1500);
    const n1 = (await ucNames(page)).length; await box.fill('zzzqqq-nomatch'); await settle(page, 1500);
    const n2 = (await ucNames(page)).length; await box.fill(''); await settle(page, 1500);
    const n3 = (await ucNames(page)).length; f.search = { term, n1, n2, n3 };
    const ok = n1 >= 1 && n1 <= names.length && n2 === 0 && n3 === names.length;
    return { n1, n2, n3, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `search counts ${names.length}/${n1}/${n2}/${n3}` };
  });
  await row(ctx, 'R515_uc_filter_chips', 'Filter: Type, Tier and archive views', async () => {
    const res2 = {};
    const clickAll = async (sel, key) => {
      const els = page.locator(sel); const n = await els.count(); const seen = [];
      for (let i = 0; i < n; i++) {
        const b = els.nth(i); if (!(await b.isVisible().catch(() => false))) continue;
        const label = (await b.innerText()).trim().replace(/\s+/g, ' ').slice(0, 30);
        await b.click(); await settle(page, 1000); seen.push(`${label}=${(await ucNames(page)).length}`);
        await b.click().catch(() => {}); await resetFilters(page); await settle(page, 600);
        if (key === 'archive') { await page.locator('[data-archive-view]').first().click().catch(() => {}); await settle(page, 600); } // radio: restore Active
      }
      res2[key] = seen;
    };
    await goReview(ctx); await resetFilters(page);
    await clickAll('[data-type-filter]', 'type'); await clickAll('[data-tier-filter]', 'tier'); await clickAll('[data-archive-view]', 'archive');
    await resetFilters(page); await goReview(ctx); f.chips = res2; f.afterChips = (await ucNames(page)).length;
    const ok = f.afterChips === names.length;
    return { ...res2, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'list did not return to full after filters' };
  });
  await row(ctx, 'R515_uc_filter_more', 'Filter: More filters panel selects', async () => {
    const mf = page.getByRole('button', { name: /More filters|Advanced/i }).first();
    if (!(await mf.count())) return { rag: 'FAIL', error: 'no More filters button' };
    await resetFilters(page); await mf.click(); await settle(page, 1000);
    const sels = page.locator('#review-more-filters select, [aria-label="Technique"], [aria-label="Kind"], [aria-label="Quality"], [aria-label="MVP"], [aria-label="Value"]'); const n = await sels.count(); const seen = [];
    for (let i = 0; i < n; i++) {
      const s = sels.nth(i); const label = await s.getAttribute('aria-label');
      const opts = await s.locator('option').evaluateAll((l) => l.map((o) => o.value));
      if (opts.length > 1) { await s.selectOption(opts[1]); await settle(page, 800); seen.push(`${label}:${opts[1]}=${(await ucNames(page)).length}`); await s.selectOption(opts[0]); await settle(page, 500); }
    }
    f.more = seen; f.afterMore = (await ucNames(page)).length;
    return { seen, rag: f.afterMore === names.length ? 'PASS' : 'FAIL', error: f.afterMore === names.length ? undefined : 'list did not return to full' };
  });

  // ---- scenario: created value ----
  await row(ctx, 'R515_value_totals', 'Value totals on the run (Review header and Overview)', async () => {
    await goReview(ctx);
    const panel = page.locator('[data-value-run-panel], [data-run-value], [data-value-total], [data-value-all-panel]');
    f.valuePanels = await panel.count();
    f.valueText = await panel.evaluateAll((l) => l.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 300)));
    f.valueState = await page.locator('[data-run-value-state]').evaluateAll((l) => l.map((x) => x.dataset.runValueState));
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 3000);
    f.overviewText = (await text(page)).slice(0, 2500);
    f.overviewValue = await page.locator('[data-value-total], [data-total-amount], [data-value-chip], [data-run-value-total]').evaluateAll((l) => l.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 80)));
    const none = f.overviewValue.length === 0 || f.overviewValue.every((x) => /none yet|not calculated/i.test(x));
    return { panels: f.valuePanels, state: f.valueState, amounts: f.overviewValue, rag: f.valuePanels && !none ? 'PASS' : 'FAIL', error: f.valuePanels ? (none ? 'value totals show None yet / Not calculated' : undefined) : 'no value panel found' };
  });
  await row(ctx, 'R515_value_uc', 'Value on a use case (card/detail value box)', async () => {
    await goReview(ctx);
    await page.getByText(names[0], { exact: true }).locator('visible=true').first().click(); await settle(page, 3000);
    const box = page.locator('[data-inspire-value-box], [data-run-value-box]'); f.ucValueBoxes = await box.count();
    f.ucValueText = await page.locator('body').innerText().then((t) => (/value/i.test(t) ? t.slice(0, 1500) : ''));
    return { boxes: f.ucValueBoxes, rag: f.ucValueBoxes ? 'PASS' : 'FAIL', error: f.ucValueBoxes ? undefined : 'no value box on the use case' };
  });
  await page.keyboard.press('Escape').catch(() => {});

  // ---- scenario: docs ----
  let listed = [];
  await row(ctx, 'R515_docs_list', 'Overview > Documents panel lists the session documents', async () => {
    await goReview(ctx);
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    await visible(page.locator('[data-overview-documents]'));
    await page.locator('[data-doc-file]').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    listed = await page.locator('[data-doc-file]').evaluateAll((l) => [...new Set(l.map((x) => x.dataset.docFile))]);
    f.docsListed = listed; f.docsText = (await text(page)).slice(0, 1500);
    return { files: listed, rag: listed.length ? 'PASS' : 'FAIL', error: listed.length ? undefined : 'no document listed' };
  });
  for (let i = 0; i < listed.length; i++) {
    const name = listed[i];
    await row(ctx, `R515_docs_dl${String(i + 1).padStart(2, '0')}`, `Download ${name}`, async () => {
      const loc = page.getByRole('button', { name: `Download ${name}`, exact: true }).first();
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), loc.click()]);
      const p = `${out}/dl_${vp}_${i}_${name.replace(/[^\w.-]/g, '_')}`; await d.saveAs(p);
      const buf = readFileSync(p); const kind = expectMagic(name);
      const head = [...buf.subarray(0, 4)].map((x) => x.toString(16).padStart(2, '0')).join('');
      const ok = buf.length > 0 && (!kind || MAGIC[kind].every((b, j) => buf[j] === b));
      meta.files.push({ vp, name, size: buf.length, head, ok });
      return { name, size: buf.length, head, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `bad artifact ${name}` };
    }, { settle: 500 });
  }
  const labels = await page.locator('[data-doc-file] button[aria-label^="View "]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label'))).catch(() => []);
  const seen = new Set(); let n = 0;
  for (const l of labels) {
    const e = l.split('.').pop().toLowerCase(); if (seen.has(e)) continue; seen.add(e);
    await row(ctx, `R515_docs_view${String(++n).padStart(2, '0')}`, `${l}`, async () => {
      await page.locator(`[data-doc-file] button[aria-label="${l}"]`).first().click(); await settle(page, 4000);
      const t = (await text(page)); const bad = /\b404\b|not found|could not (load|open)/i.test(t.slice(0, 600));
      return { sample: t.slice(0, 200), rag: bad ? 'FAIL' : 'PASS', error: bad ? 'viewer shows 404/not found' : undefined };
    }, { settle: 1500 });
    await page.keyboard.press('Escape').catch(() => {});
    await page.locator('[data-overview-documents]').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  }
  await ctx.context.close();
}
res.meta = meta; res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
