// C27 (RC7C-C-01): the strategy PDF the App saves after "Accept and save" must be small enough for /api/inspire/docs/save
// (the live App posted 30,295,924 bytes and got HTTP 413). The recorded demo (17 use cases) is built through the same raster
// path as the App: strategyDoc's buildAgentPdf(args, rasterize) with a rasterizer that draws each page SVG on a canvas.
// Node-side equivalent: headless Chromium (playwright) draws the SVG exactly as generateDocs.svgToPng does (Image + canvas, 2x scale),
// and honours the type and quality buildAgentPdf asks for.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';
import { buildAgentPdf } from '../src/lib/docgen/agentPdf.js';
import { infographicPdf, modelFor } from '../src/lib/generateDocs.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { trackingIdOf } from '../src/lib/useCaseFields.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = show.inspire['GET /api/inspire/results?session_id=2001'].body.results.domains.flatMap((d) => d.use_cases);
const values = {};
rows.slice(0, 13).forEach((r, i) => {
  const amt = 500000 + i * 150000;
  values[r.No] = { amount: amt, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: `Acting on ${String(r.Name).toLowerCase()} returns about ${Math.round(amt / 1e5) / 10}M a year.`,
    yearly: [1, 2, 3].map((year) => ({ year, low: amt * year * 0.25, likely: amt * year * 0.4, high: amt * year * 0.55 })),
    factors: [{ name: 'Margin kept', share: 0.6, formula: 'buyers kept x margin per buyer' }, { name: 'Cost avoided', share: 0.4, formula: 'calls avoided x cost per call' }] };
});
const ARGS = { businessName: 'Retail', useCases: rows, values, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.', 'These use cases keep buyers and cut waste.'] };

// Same drawing as generateDocs.svgToPng(svg, scale, { type, quality }): Image + canvas at `scale`, white page, encoded as asked.
const makeRasterize = (page) => async (svg, scale = 1, { type = 'image/png', quality } = {}) => {
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg) || [];
  const dataUrl = await page.evaluate(async ([s, k, t, q]) => {
    const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(s) || [];
    const img = new Image();
    await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`; });
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL(t, q);
  }, [svg, scale, type, quality]);
  return { dataUrl, width: Math.round(w * scale), height: Math.round(h * scale), type };
};

import { unzlibSync, zlibSync } from 'fflate';
import pako from 'pako';
test('DIAG: deflate', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage(); const rz = makeRasterize(page); const tot = {}; const ms = {};
    const { rasterPage } = await import('../src/lib/docgen/pngIndexed.js');
    const { agentPdfSvgs } = await import('../src/lib/docgen/agentPdf.js');
    const svgs = agentPdfSvgs(ARGS);
    for (const [n, svg] of svgs.entries()) {
      if (n % 2) continue;
      const r = await rasterPage(rz, svg, 2.1, { quality: 0.5 });
      const b = Uint8Array.from(Buffer.from(r.dataUrl.split(',')[1], 'base64'));
      let o = 8; const idat = [];
      while (o < b.length) { const len = new DataView(b.buffer).getUint32(o); const ty = String.fromCharCode(...b.subarray(o + 4, o + 8)); if (ty === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len)); o += 12 + len; }
      const raw = unzlibSync(Buffer.concat(idat));
      const tries = {
        base: () => zlibSync(raw, { level: 9 }),
        f_mem12: () => zlibSync(raw, { level: 9, mem: 12 }),
        f_mem8: () => zlibSync(raw, { level: 9, mem: 8 }),
        p_def: () => pako.deflate(raw, { level: 9, memLevel: 9 }),
        p_filt: () => pako.deflate(raw, { level: 9, memLevel: 9, strategy: 1 }),
        p_rle: () => pako.deflate(raw, { level: 9, memLevel: 9, strategy: 3 }),
        p_def8: () => pako.deflate(raw, { level: 9, memLevel: 8 }),
      };
      for (const k2 in tries) { const t0 = performance.now(); const z = tries[k2](); ms[k2] = (ms[k2] || 0) + performance.now() - t0; tot[k2] = (tot[k2] || 0) + z.length; }
      tot.cur = (tot.cur || 0) + idat.reduce((a, c) => a + c.length, 0);
    }
    console.log('DIAG DEFLATE', JSON.stringify(tot), 'ms', JSON.stringify(Object.fromEntries(Object.entries(ms).map(([a, v]) => [a, Math.round(v)]))));
  } finally { await browser.close(); }
});
