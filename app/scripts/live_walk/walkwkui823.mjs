// wkui (REQ-823): the catalog, per-use-case and infographic PDFs show tinted bands, coloured charts and tier colours. Downloads every PDF the Documents panel lists for the session,
// renders page 1 (and 2, for context) to PNG with mupdf (WebAssembly, installed inside the walk job; the Arclet has no PDF renderer) and measures the pixels.
// Needs documents already generated for the session (run journey_docs.mjs first). Usage: --session <run id>. Shots: shots/REQ-823_<file>_p<n>_<viewport>.png (the page PNGs) and shots/REQ-823_<viewport>.png (the panel).
// Colour rule (c44Colour.test.mjs): a pixel is saturated at HSV saturation >= 0.4 and channel spread >= 48; PASS needs saturated fraction >= 0.08 and >= 3 hue buckets (30 degrees, each >= 0.3% of the page) on page 1,
// and a tinted band: the top 6% and bottom 6% rows that are saturated across >= 80% of their width.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const notes = () => (globalThis.__wkui823 ||= {});
export function colourStats(rgb, w, h, n = 3) {
  let sat = 0; const hue = new Array(12).fill(0);
  const rowSat = new Array(h).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * n; const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (mx > 0 && d / mx >= 0.4 && d >= 48) {
        sat++; rowSat[y]++;
        const hh = d === 0 ? 0 : (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
        hue[Math.floor(hh / 30) % 12]++;
      }
    }
  }
  const total = w * h; const edge = Math.max(1, Math.round(h * 0.06));
  const bandRows = (from, to) => { let k = 0; for (let y = from; y < to; y++) if (rowSat[y] >= 0.8 * w) k++; return k; };
  return { fraction: +(sat / total).toFixed(4), hues: hue.filter((c) => c / total >= 0.003).length, hueBuckets: hue.map((c) => +(c / total).toFixed(4)), topBandRows: bandRows(0, edge), bottomBandRows: bandRows(h - edge, h), edge };
}
async function mupdf(dir) {
  try { return await import('mupdf'); } catch { /* install once, inside the walk job */ }
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/package.json`, '{"name":"pdfr","private":true,"type":"module"}');
  execFileSync('npm', ['i', '--no-audit', '--no-fund', '--loglevel=error', 'mupdf'], { cwd: dir, stdio: 'inherit' });
  return import(`${dir}/node_modules/mupdf/dist/mupdf.js`);
}
export function renderPages(m, buf, pages = [0, 1]) {
  const doc = m.Document.openDocument(buf, 'application/pdf'); const out = [];
  const count = doc.countPages();
  for (const p of pages.filter((q) => q < count)) {
    const pix = doc.loadPage(p).toPixmap(m.Matrix.scale(1, 1), m.ColorSpace.DeviceRGB, false, true);
    out.push({ page: p + 1, w: pix.getWidth(), h: pix.getHeight(), n: pix.getNumberOfComponents(), px: pix.getPixels(), png: pix.asPNG() });
  }
  return { count, pages: out };
}
export const spec = {
  id: 'REQ-823', title: 'PDFs show tinted bands, charts and tier colours (page 1 rendered in the walk job)', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const n = notes(); Object.keys(n).forEach((k) => delete n[k]); n.files = [];
    const m = await mupdf(`${process.cwd()}/pdfr`);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await page.waitForTimeout(2000);
    await page.locator('[data-overview-panel=documents]').click(); await page.waitForTimeout(3000);
    await page.locator('[data-overview-documents]').first().waitFor({ timeout: 30000 });
    n.listed = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    mkdirSync(`${a.out}/shots`, { recursive: true });
    const vp = a.viewport || globalThis.__wkui823vp || 'vp';
    for (const name of n.listed.filter((x) => /\.pdf$/i.test(x))) {
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${name}`, exact: true }).first().click()]);
      const p = `${a.out}/pdf_${name.replace(/[^\w.-]/g, '_')}`; await d.saveAs(p);
      const r = renderPages(m, readFileSync(p));
      const rec = { name, pages: r.count, stats: r.pages.map((q) => ({ page: q.page, w: q.w, h: q.h, ...colourStats(q.px, q.w, q.h, q.n) })) };
      r.pages.forEach((q) => writeFileSync(`${a.out}/shots/REQ-823_${name.replace(/[^\w.-]/g, '_')}_p${q.page}_${page.viewportSize().width}x${page.viewportSize().height}.png`, q.png));
      n.files.push(rec);
    }
    n.nonPdf = n.listed.filter((x) => !/\.pdf$/i.test(x));
  },
  async expect() {
    const c = checks(); const n = notes();
    c.ok(n.listed && n.listed.length, 'the Documents panel lists no file: generate documents for the session first (journey_docs.mjs)');
    c.ok((n.files || []).length >= 1, `no PDF listed (listed: ${(n.listed || []).join(', ')})`);
    for (const f of n.files || []) {
      const p1 = f.stats[0];
      if (!p1) { c.ok(false, `${f.name}: no page 1`); continue; }
      c.ok(p1.fraction >= 0.08, `${f.name} page 1: saturated fraction ${p1.fraction} < 0.08`);
      c.ok(p1.hues >= 3, `${f.name} page 1: ${p1.hues} hues < 3 (buckets ${JSON.stringify(p1.hueBuckets)})`);
      c.ok(p1.topBandRows > 0 || p1.bottomBandRows > 0, `${f.name} page 1: no tinted band across the top or bottom edge`);
    }
    console.log('WKUI823 ' + JSON.stringify({ listed: n.listed, files: (n.files || []).map((f) => ({ name: f.name, pages: f.pages, stats: f.stats.map((s) => ({ page: s.page, fraction: s.fraction, hues: s.hues, top: s.topBandRows, bottom: s.bottomBandRows })) })) }));
    return c.failures;
  },
};
main(spec, import.meta.url);
