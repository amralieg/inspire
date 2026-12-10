// b199 scratch measurement (removed before merge): where the strategy PDF bytes go, and what each lever saves.
import test from 'node:test';
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pako from 'pako';
import { chromium } from 'playwright';
import { buildAgentPdf, PDF_RASTER } from '../src/lib/docgen/agentPdf.js';
import { decodePng, indexedPng } from '../src/lib/docgen/pngIndexed.js';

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
const L = (...a) => console.log('EXP199', ...a);
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const idatOf = (b) => { const parts = []; let plte = 0; for (let o = 8; o < b.length;) { const n = u32(b, o); const t = String.fromCharCode(...b.subarray(o + 4, o + 8)); if (t === 'IDAT') parts.push(b.subarray(o + 8, o + 8 + n)); if (t === 'PLTE') plte = n / 3; o += n + 12; } return { idat: Buffer.concat(parts), plte, bits: b[24] }; };
const RAW = []; // inflated indexed rows of every PNG page

async function build(label, onPng) {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage(); const base = makeRasterize(page);
    const rasterize = async (svg, scale, opt) => { const r = await base(svg, scale, opt); if (onPng && (opt?.type || 'image/png') === 'image/png') await onPng(r, scale); return r; };
    const t0 = Date.now(); const bytes = await buildAgentPdf(ARGS, rasterize);
    L(label, 'pdf', bytes.length, 'ms', Date.now() - t0); return bytes;
  } finally { await browser.close(); }
}

test('b199 T1 baseline: per page kind, size, palette, duplicates', async () => {
  const bytes = await build('T1', async () => {});
  const s = Buffer.from(bytes).toString('latin1');
  let idat = 0; let jpeg = 0; let np = 0; let nj = 0; const hashes = new Map(); let streamsOther = 0;
  const re = /(\d+) 0 obj\n(<<[\s\S]*?>>)\nstream\n/g; let m;
  while ((m = re.exec(s))) {
    const len = +/\/Length (\d+)/.exec(m[2].replace(/<[0-9a-f]{20,}>/g, ''))[1]; const body = bytes.subarray(m.index + m[0].length, m.index + m[0].length + len);
    if (/\/Subtype \/Image/.test(m[2])) {
      const h = crypto.createHash('md5').update(body).digest('hex'); hashes.set(h, (hashes.get(h) || 0) + 1);
      if (/DCTDecode/.test(m[2])) { jpeg += len; nj++; L('T1 page jpeg', m[1], len); } else {
        idat += len; np++; const pal = /\/Indexed \/DeviceRGB (\d+)/.exec(m[2])[1]; const bits = /\/BitsPerComponent (\d+)/.exec(m[2])[1];
        L('T1 page png', m[1], len, 'pal', +pal + 1, 'bits', bits, /\/Width (\d+) \/Height (\d+)/.exec(m[2]).slice(1).join('x'));
        RAW.push(zlib.inflateSync(body));
      }
    } else streamsOther += len;
  }
  L('T1 sum idat', idat, 'pages', np, 'jpeg', jpeg, 'pages', nj, 'other streams', streamsOther, 'rest', bytes.length - idat - jpeg - streamsOther, 'dup images', [...hashes.values()].filter((v) => v > 1).join(','));
});

for (const [k, opt] of Object.entries({ L8: { level: 8 }, L8M9: { level: 8, memLevel: 9 }, L9M9: { level: 9, memLevel: 9 }, L7M9: { level: 7, memLevel: 9 } })) {
  test(`b199 T2 deflate ${k}`, () => {
    const t0 = Date.now(); let n = 0; for (const r of RAW) n += pako.deflate(r, opt).length;
    let z = 0; for (const r of RAW.slice(0, 8)) z += zlib.deflateSync(r, { ...opt, memLevel: opt.memLevel || 8 }).length;
    L('T2', k, 'sum', n, 'ms', Date.now() - t0, 'node-zlib first8', z);
  });
}

test('b199 T3 scale 2.084', async () => { const was = PDF_RASTER.scale; PDF_RASTER.scale = 2.084; try { await build('T3 s2.084'); } finally { PDF_RASTER.scale = was; } });
test('b199 T4 scale 2.08', async () => { const was = PDF_RASTER.scale; PDF_RASTER.scale = 2.08; try { await build('T4 s2.08'); } finally { PDF_RASTER.scale = was; } });

test('b199 T5 palette 12 and 8', async () => {
  const sum = { 16: 0, 12: 0, 8: 0 }; const nul = { 16: 0, 12: 0, 8: 0 };
  await build('T5', async (r) => {
    const img = decodePng(Buffer.from(r.dataUrl.split(',')[1], 'base64'));
    for (const max of [16, 12, 8]) { const out = indexedPng(img, { max }); if (out) sum[max] += idatOf(out).idat.length; else nul[max]++; }
  });
  L('T5 idat by max', JSON.stringify(sum), 'null', JSON.stringify(nul));
});
