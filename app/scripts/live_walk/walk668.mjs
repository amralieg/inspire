// REQ-668 live walk: the overall PDF is cover, executive summary, then per domain a separator page and a one-page summary, then exactly one page per use case.
// Usage: --session <run id> [--viewport desktop|laptop]. Generates the overall PDF (only PDF ticked), downloads it, reads the page count from the PDF's /Count,
// and compares it with the run: pages - 2 * domains - use cases = the fixed pages (cover, summary, charts, value...), which must be 2..10 and the same at both viewports.
// One row and one screenshot per viewport. The PDF pages are images, so the count is read from the page tree, not from text.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Page count of a PDF buffer: the /Count of the root /Pages node (the largest, since a flat tree has one).
export function pdfPageCount(buf) {
  const s = Buffer.from(buf).toString('latin1');
  const counts = [...s.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  if (counts.length) return Math.max(...counts);
  return [...s.matchAll(/\/Type\s*\/Page\b(?!s)/g)].length;
}

// Failures of one PDF: fixed pages is what is left after the domain pages and one page per use case.
export function pdfFailures({ pages, domains, useCases }) {
  const f = [];
  if (!pages) f.push('no pages found in the PDF');
  if (!domains) f.push('no domain tile on the Overview');
  if (!useCases) f.push('no use case on the review page');
  if (f.length) return f;
  const fixed = pages - 2 * domains - useCases;
  if (fixed < 2) f.push(`${pages} pages for ${domains} domains and ${useCases} use cases: fewer than cover + summary (${fixed} fixed pages)`);
  if (fixed > 10) f.push(`${pages} pages for ${domains} domains and ${useCases} use cases: ${fixed} fixed pages, a use case or domain spans more than its pages`);
  return f;
}

async function run() {
  const { args, launch, openContext, settle, results, mark, since, APP } = await import('./walklib.mjs');
  const { UC_SELECT } = await import('./walkpick.mjs');
  const a = args(); const out = a.out; const session = a.session;
  if (!session) throw new Error('--session required');
  const res = results(out, { walk: 'walk668', session });
  const browser = await launch(); let red = 0;
  for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
    const ctx = await openContext(browser, { viewport, theme: 'light' });
    const { page, log } = ctx; const dlg = page.locator('[role=dialog]');
    const r = { id: 'REQ-668_pdf', viewport, title: 'Overall PDF: page count follows domains and use cases', failures: [] };
    const m = mark(log);
    try {
      await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
      r.useCases = await page.getByRole('checkbox', { name: /^Select (?!all)/i }).count();
      await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
      r.domains = await page.locator('[data-domain-tile]').count();
      await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
      await page.locator('[data-overview-documents]').first().waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click();
      await dlg.first().waitFor({ state: 'visible', timeout: 20000 });
      for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
        const b = page.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
        if (((await b.getAttribute('aria-checked')) === 'true') !== (k === 'pdf')) await b.click();
      }
      let fin = null;
      for (let k = 0; k < 14 && !fin; k++) {
        const g = dlg.getByRole('button', { name: /Generate \d+ files?/ });
        if (await g.count()) fin = g.first(); else { await dlg.getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(1500); }
      }
      if (!fin) throw new Error('never reached the final Generate button');
      await fin.click();
      let done = false;
      for (let k = 0; k < 90 && !done; k++) { done = /\d+ files? ready/.test(await page.locator('body').innerText()); if (!done) await page.waitForTimeout(5000); }
      if (!done) throw new Error('PDF did not finish in 7.5 min');
      await page.screenshot({ path: `${out}/shots/${r.id}_${viewport}.png` }).catch(() => {}); r.shot = `shots/${r.id}_${viewport}.png`;
      const go = dlg.getByRole('button', { name: 'Go to Documents' }); if (await go.count()) await go.click(); else await dlg.getByRole('button', { name: 'Close' }).first().click().catch(() => {});
      await settle(page, 2000);
      const dl = page.locator('[data-doc-file]').filter({ hasText: /\.pdf/i }).first().getByRole('button', { name: /^Download / }).first();
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), dl.click()]);
      const p = `${out}/overall_${viewport}.pdf`; await d.saveAs(p);
      const buf = readFileSync(p); r.pdfBytes = buf.length; r.head = buf.subarray(0, 5).toString('latin1'); r.pages = pdfPageCount(buf);
      r.failures.push(...(r.head.startsWith('%PDF') ? [] : ['not a PDF']), ...pdfFailures(r));
      r.fixedPages = r.pages - 2 * r.domains - r.useCases;
    } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 250)); r.shot ||= `shots/${r.id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {}); }
    Object.assign(r, since(log, m));
    r.rag = r.failures.length || r.consoleErrors?.length || r.pageErrors?.length || r.badResponses?.length ? 'FAIL' : 'PASS'; if (r.rag !== 'PASS') red++;
    res.rows.push(r); res.save(); console.log(JSON.stringify({ id: r.id, viewport, rag: r.rag, pages: r.pages, domains: r.domains, useCases: r.useCases, failures: r.failures }));
    await ctx.context.close();
  }
  await browser.close(); res.save(); process.exit(red ? 1 : 0);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run();
