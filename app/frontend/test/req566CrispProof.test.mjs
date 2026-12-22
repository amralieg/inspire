// REQ-566 (Amr 27 Nov: "the docs is very pixalised, there are over lapping text"): the strategy PDF is crisp (>= 200 DPI on every page)
// and no two text boxes overlap. Must-keep: the real builder output passes. Must-fail: a raster drawn at scale 1 (pixelated) and a planted
// text laid over an existing one are each caught by the same guard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { buildAgentPdf, agentPdfSvgs, PDF_RASTER } from '../src/lib/docgen/agentPdf.js';
import { ARGS } from './c27x_fixture.mjs';

let browser; let page;
test.before(async () => { browser = await chromium.launch({ headless: true }); page = await browser.newPage(); });
test.after(async () => { await browser.close(); });

const rasterOf = () => async (svg, scale = 1, { type = 'image/png', quality } = {}) => {
  const k = scale;
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg) || [];
  const dataUrl = await page.evaluate(async ([s, kk, t, q]) => {
    const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(s) || [];
    const img = new Image();
    await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`; });
    const c = document.createElement('canvas'); c.width = Math.round(w * kk); c.height = Math.round(h * kk);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL(t, q);
  }, [svg, k, type, quality]);
  return { dataUrl, type, width: Math.round(w * k), height: Math.round(h * k), bytes: Uint8Array.from(Buffer.from(dataUrl.split(',')[1], 'base64')) };
};
function minDpi(bytes) {
  const s = Buffer.from(bytes).toString('latin1');
  const boxes = [...s.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map((m) => Number(m[1]));
  const imgs = [...s.matchAll(/\/Type \/XObject\s*\/Subtype \/Image\s*\/Width (\d+)/g)].map((m) => Number(m[1]));
  assert.ok(imgs.length > 0 && imgs.length === boxes.length, `${imgs.length} images on ${boxes.length} pages`);
  return Math.min(...imgs.map((px, i) => (px / boxes[i]) * 72));
}
const crisp = (bytes) => assert.ok(minDpi(bytes) >= 199.5, `lowest page is ${minDpi(bytes).toFixed(0)} DPI`);

const overlaps = async (svg) => {
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg) || [];
  await page.setViewportSize({ width: Number(w) + 40, height: Number(h) + 40 });
  await page.setContent(`<html><body style="margin:0"><div id="host" style="position:absolute;left:0;top:0">${svg}</div></body></html>`);
  return page.evaluate(() => {
    const boxes = [];
    const push = (r, fs, t) => { if (r.width > 1 && r.height > 1) { const hh = Math.min(r.height, fs * 0.95); boxes.push({ t: t.slice(0, 30), x: r.left, y: r.top + (r.height - hh) / 2, w: r.width, h: hh }); } };
    const wk = document.createTreeWalker(document.getElementById('host'), NodeFilter.SHOW_TEXT);
    for (let n = wk.nextNode(); n; n = wk.nextNode()) {
      const t = n.nodeValue.trim(); const el = n.parentElement; if (!t || el.closest('style, defs')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) push(r, parseFloat(getComputedStyle(el).fontSize) || 12, t);
    }
    const bad = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]; const b = boxes[j];
      const ov = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      if (ov > 4 && ov > 0.05 * Math.min(a.w * a.h, b.w * b.h)) bad.push(`${a.t} x ${b.t}`);
    }
    return { n: boxes.length, bad };
  });
};

test('REQ-566 must-keep: the real strategy PDF is >= 200 DPI on every page', async () => {
  crisp(await buildAgentPdf(ARGS, rasterOf()));
});
test('REQ-566 must-fail: a page raster dropped to scale 1 (96 DPI) is caught', async () => {
  const was = PDF_RASTER.scale; PDF_RASTER.scale = 1; // the planted regression: the page raster drops to 96 DPI
  let bytes; try { bytes = await buildAgentPdf(ARGS, rasterOf()); } finally { PDF_RASTER.scale = was; }
  assert.throws(() => crisp(bytes), /DPI/);
});
test('REQ-566 must-keep: no two texts overlap on the real cover and summary pages', async () => {
  for (const svg of agentPdfSvgs(ARGS).slice(0, 3)) { const r = await overlaps(svg); assert.ok(r.n > 0); assert.deepEqual(r.bad, []); }
});
test('REQ-566 must-fail: a text planted over another is caught', async () => {
  const svg = agentPdfSvgs(ARGS).find((s) => /<text[^>]*>[^<]{4,}<\/text>/.test(s));
  const m = /<text[^>]*>[^<]{4,}<\/text>/.exec(svg)[0];
  const bad = svg.replace('</svg>', `${m.replace(/<text/, '<text transform="translate(1,1)"')}</svg>`);
  const r = await overlaps(bad);
  assert.ok(r.bad.length > 0, 'planted overlap not seen');
});
