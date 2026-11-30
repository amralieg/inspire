// C33 (REQ-560): the agent PDF must fit the 8 MiB /api/inspire/docs/save takes. Live, the brief PDF of 40 use cases (a 168 use case run) was
// refused with "The file is over 8 MB, the most that can be saved", so the run had no PDF. D5: buildAgentPdf writes an over-cap PDF as a vector PDF
// (shapes and real text, pdfLayout.js + pdfDoc.pdfFromVectorPages), and says why when even that does not fit.
// The first tests use a stand-in rasterizer and layout; the last draws the recorded NYC Taxi strategy PDF in a headless browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as agentPdf from '../src/lib/docgen/agentPdf.js';

const { buildAgentPdf, agentPdfSvgs } = agentPdf;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const require = createRequire(import.meta.url);
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = Object.entries(show.inspire).find(([k]) => k.startsWith('GET /api/inspire/results?'))[1].body.results.domains.flatMap((d) => d.use_cases);
const ARGS = { businessName: 'Retail', useCases: rows, values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.'] };
const CAP = 8 * 1024 * 1024;
// The text a viewer extracts: every Flate stream inflated, the (...) strings of its Tj operators joined.
const pdfText = (bytes) => {
  const raw = Buffer.from(bytes).toString('latin1'); const out = [];
  for (let at = raw.indexOf('stream\n'); at >= 0; at = raw.indexOf('stream\n', at + 7)) {
    const end = raw.indexOf('endstream', at); const body = Buffer.from(raw.slice(at + 7, end), 'latin1');
    let t = ''; try { t = zlib.inflateSync(body).toString('latin1'); } catch { continue; }
    for (const m of t.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)) out.push(m[1].replace(/\\([()\\])/g, '$1'));
  }
  return out.join('\n');
};
const PAGES = agentPdfSvgs(ARGS).length;

// Each page costs perPage bytes at scale 2.1, and (scale / 2.1)^2 of that at another scale. The bytes are JPEG-typed so the page goes in as is.
const rasterOf = (perPage, scales) => async (svg, scale = 1, { type = 'image/png' } = {}) => {
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg) || [];
  if (type === 'image/png') return { dataUrl: 'data:image/png;base64,AAAA', type, width: Math.round(w * scale), height: Math.round(h * scale) };
  scales.add(scale);
  const n = Math.max(16, Math.round(perPage * (scale / 2.1) ** 2));
  const bytes = Buffer.alloc(n, 0x41);
  return { dataUrl: `data:image/jpeg;base64,${bytes.toString('base64')}`, type: 'image/jpeg', width: Math.round(w * scale), height: Math.round(h * scale) };
};

test('C33: the PDF cap the browser fits is the cap the save route enforces', () => {
  assert.equal(agentPdf.PDF_MAX_BYTES, require('../../backend/lib/docFiles.js').DOC_MAX_BYTES);
  assert.equal(agentPdf.PDF_MAX_BYTES, CAP);
});

// A layout stand-in: one text line per page, so the vector PDF has text a viewer can extract.
const layoutOf = (calls) => async (svg) => {
  calls.push(svg.length);
  return { w: 794, h: 1123, ops: [{ t: 'rect', x: 0, y: 0, w: 794, h: 1123, r: 0, fill: { r: 255, g: 255, b: 255, a: 1 }, stroke: null }, { t: 'text', x: 40, y: 80, size: 13, text: 'Vector page text', bold: false, italic: false, serif: false, color: { r: 0, g: 0, b: 0, a: 1 }, width: 120, natural: 110, spacing: 0 }] };
};

test('C33 D5 (must-fail before): a PDF that would be 1.8 times the save cap at 200 DPI is written as a vector PDF that fits the cap', async () => {
  assert.ok(PAGES > 10, `the PDF has ${PAGES} pages`);
  const scales = new Set(); const calls = [];
  const bytes = await buildAgentPdf(ARGS, rasterOf(Math.round((CAP * 1.8) / PAGES), scales), { layout: layoutOf(calls) });
  assert.ok(bytes.length <= CAP, `the PDF is ${bytes.length} bytes, over the ${CAP} the save route takes`);
  assert.equal(calls.length, PAGES, 'every page was read as vectors');
  assert.deepEqual([...scales], [2.1], 'no page was drawn again at a lower scale');
  assert.equal(new TextDecoder('latin1').decode(bytes.subarray(0, 8)), '%PDF-1.4');
  assert.equal(pdfText(bytes).split('Vector page text').length - 1, PAGES, 'the text of every page is in the file as text');
});

test('C33 (must-keep): a PDF under the cap is drawn once, at 200 DPI', async () => {
  const scales = new Set();
  const bytes = await buildAgentPdf(ARGS, rasterOf(Math.round((CAP * 0.5) / PAGES), scales));
  assert.deepEqual([...scales], [2.1]);
  assert.ok(bytes.length < CAP);
});

test('C33 (must-fail): a PDF that does not fit even as vectors is refused with the reason, before any save', async () => {
  const scales = new Set();
  await assert.rejects(buildAgentPdf(ARGS, rasterOf(Math.round((CAP * 6) / PAGES), scales), { layout: layoutOf([]), maxBytes: 2000 }), (e) => {
    assert.match(e.message, new RegExp(`^The PDF of ${rows.length} use cases is [\\d.]+ MB, over the 0\\.0 MB that can be saved\\. Pick fewer use cases\\.$`));
    return true;
  });
  await assert.rejects(buildAgentPdf(ARGS, rasterOf(Math.round((CAP * 6) / PAGES), scales)), /Pick fewer use cases/, 'with no layout (outside a browser) the over-cap PDF is refused');
});

test('C33 D5 (must-fail before): the recorded NYC Taxi strategy PDF, drawn by the App in a browser, is under 8 MiB and its text can be extracted', { timeout: 600000 }, async () => {
  const { chromium } = require('playwright');
  const { pdfArgs, pageRasterize, pageLayout } = await import('../../scripts/showcasePdfs.mjs');
  const { groupByObjective } = await import('../src/lib/strategyDoc.js');
  const nyc = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/nyctaxi.json.br'))));
  const args = { ...(await pdfArgs(nyc)), groups: groupByObjective, groupLabelKey: 'objective_label' };
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const bytes = Buffer.from(await buildAgentPdf(args, pageRasterize(page), { maxBytes: CAP / 4, layout: await pageLayout(await browser.newPage()) }));
    assert.ok(bytes.length < CAP / 4, `the PDF is ${bytes.length} bytes`);
    const text = pdfText(bytes);
    assert.match(text, /NYC|Taxi/i, 'the business name is text in the PDF');
    for (const u of args.useCases.slice(0, 3)) assert.ok(text.includes(String(u.name || u.Name).slice(0, 18)), `the use case "${String(u.name || u.Name)}" is text in the PDF`);
  } finally { await browser.close(); }
});

// REQ-593 D1 + D2: drawn in a browser, every PDF page is A4 at scale 1 (794 x 1123 CSS px), its text has contrast 4.5:1 against the fill it sits on,
// its body text is 10-12 pt (no zoom past that) and no element, or the page's own content, spills past the page box.
test('REQ-593 D1 D2: each PDF page is A4, every text run has contrast >= 4.5:1, body text is 10-12 pt, nothing outside the page', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const probe = () => {
      const chan = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      const lum = (c) => 0.2126 * chan(c[0]) + 0.7152 * chan(c[1]) + 0.0722 * chan(c[2]);
      const rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
      const bgOf = (el) => {
        for (let e = el; e; e = e.parentElement) {
          const cs = getComputedStyle(e); const p = rgb(cs.backgroundColor); if (p && p.a > 0.5) return p.c;
          const g = cs.backgroundImage.match(/rgb\((\d+), (\d+), (\d+)/); if (g) return [+g[1], +g[2], +g[3]];
        }
        return [255, 255, 255];
      };
      const root = document.querySelector('[data-kind]'); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const low = []; const sizes = {}; let n;
      while ((n = w.nextNode())) {
        const t = n.textContent.trim(); const el = n.parentElement; if (!t || el.closest('style')) continue;
        const cs = getComputedStyle(el); const fg = rgb(cs.color); if (!fg) continue;
        const bg = bgOf(el); const hi = Math.max(lum(fg.c), lum(bg)); const lo = Math.min(lum(fg.c), lum(bg));
        if ((hi + 0.05) / (lo + 0.05) < 4.5) low.push(`${t.slice(0, 18)} ${cs.color} on ${bg}`);
        let z = 1; for (let e = el; e; e = e.parentElement) z *= parseFloat(getComputedStyle(e).zoom) || 1;
        const pt = (parseFloat(cs.fontSize) * 0.75 * z).toFixed(1); sizes[pt] = (sizes[pt] || 0) + t.length;
      }
      const mode = Number(Object.entries(sizes).sort((a, b) => b[1] - a[1])[0][0]);
      const ct = document.querySelector('.content'); let out = ct && ct.scrollHeight > ct.clientHeight + 2 ? 1 : 0;
      for (const e of document.querySelectorAll('.content *:not(svg *):not(svg)')) { const b = e.getBoundingClientRect(); if (b.width && (b.right > 795 || b.bottom > 1124 || b.left < -1 || b.top < -1)) out += 1; }
      return { kind: root.dataset.kind, low, mode, out };
    };
    const pages = agentPdf.agentPdfPages(ARGS);
    for (const p of pages) {
      assert.match(p.svg, /width="794" height="1123" viewBox="0 0 794 1123"/, 'A4 at scale 1');
      await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const r = await page.evaluate(probe);
      assert.deepEqual(r.low, [], `${r.kind} page: text under 4.5:1`);
      assert.ok(r.mode >= 10 && r.mode <= 12, `${r.kind} page: body text is ${r.mode} pt`);
      assert.equal(r.out, 0, `${r.kind} page: ${r.out} elements outside the page box`);
    }
  } finally { await browser.close(); }
});

// REQ-593 D3 D13 D14: the PDF ends with an infographic page of four labelled parts, each with its own graphic, unless args.includeInfographic is false.
const IG_PARTS = ['what', 'why', 'benefit', 'value'];
test('REQ-593 D3 D13 D14: the PDF has an infographic page (What, Why we do it, Benefit, Value; each with a graphic) by default, and not when switched off', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  const ig = pages.filter((p) => p.kind === 'infographic');
  assert.equal(ig.length, 1, 'one infographic page by default');
  assert.equal(pages.at(-1).kind, 'infographic', 'appended last');
  const svg = ig[0].svg;
  for (const k of IG_PARTS) assert.match(svg, new RegExp(`data-ig="${k}"`), `part ${k}`);
  for (const label of ['Problem/Opportunity', 'Solution', 'Benefits', 'Value']) assert.ok(svg.includes(`>${label}<`), `label ${label}`);
  for (const k of IG_PARTS) {
    const part = new RegExp(`<div class="igbox" data-ig="${k}">([\\s\\S]*?)<!--/ig-->`).exec(svg)?.[1] || '';
    assert.match(part, /class="iggfx"/, `part ${k} has its graphic`);
    assert.match(part, /<svg|class="igbar"|class="igflow"/, `part ${k} graphic is an icon, bar or flow`);
  }
  assert.match(svg, /class="igtile"/, 'icon + number tiles');
  assert.match(svg, /class="igflow"/, 'a flow');
  assert.ok(/data-ig="value"[\s\S]*?Not calculated yet/.test(svg), 'no value: "Not calculated yet"');
  const off = agentPdf.agentPdfPages({ ...ARGS, includeInfographic: false });
  assert.equal(off.filter((p) => p.kind === 'infographic').length, 0, 'switched off');
  assert.equal(agentPdf.agentPdfPages({ ...ARGS, includeInfographic: true }).at(-1).kind, 'infographic');
});

// REQ-593 D12: in the browser, boxes in one row share top and height, boxes in one column share left and width (infographic boxes and every stat tile row).
test('REQ-593 D12: PDF boxes in one row share top and height; boxes in one column share left and width', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const all = agentPdf.agentPdfPages(ARGS);
    assert.ok(all.some((p) => p.kind === 'infographic'), 'the infographic page exists');
    for (const p of all) {
      await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const bad = await page.evaluate(() => {
        const groups = [...document.querySelectorAll('.igbox, table.stats tr')].map((el) => [...(el.matches('tr') ? el.children : [el])]);
        const boxes = [...document.querySelectorAll('.igbox')].map((e) => e.getBoundingClientRect());
        const rows = []; const cols = [];
        for (const g of groups.filter((x) => x.length > 1)) { const r = g.map((e) => e.getBoundingClientRect()); rows.push(r); }
        const by = (key, list) => { const o = {}; for (const r of list) (o[Math.round(r[key])] ||= []).push(r); return Object.values(o); };
        const out = [];
        for (const r of rows) if (new Set(r.map((b) => Math.round(b.top))).size > 1 || new Set(r.map((b) => Math.round(b.height))).size > 1) out.push('row top/height');
        for (const g of by('top', boxes)) if (new Set(g.map((b) => Math.round(b.height))).size > 1) out.push('igbox row height');
        for (const g of by('left', boxes)) if (new Set(g.map((b) => Math.round(b.width))).size > 1) out.push('igbox column width');
        cols.length = 0;
        return out;
      });
      assert.deepEqual(bad, [], `${p.kind} page`);
      if (p.kind === 'infographic') assert.equal(await page.evaluate(() => document.querySelectorAll('.igbox').length), 4);
    }
  } finally { await browser.close(); }
});

// REQ-593 D3 D9, superseded by REQ-593g: the one page of every use case carries the four parts (Problem/Opportunity, Solution, Benefits, Value) in both layouts; no separate strip.
test('REQ-593g D3 D9: every use case page carries Problem/Opportunity, Solution, Benefits and Value in both layouts, and no strip', () => {
  const ids = [...new Set(agentPdf.agentPdfPages(ARGS).flatMap((p) => [...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((x) => x[1])))];
  assert.ok(ids.length >= 10, `${ids.length} use cases on cards`);
  for (const layout of [undefined, 'infographic', 'standard']) {
    const svg = agentPdf.agentPdfPages({ ...ARGS, layout }).map((p) => p.svg).join('\n');
    assert.doesNotMatch(svg, /data-ucig=/, `layout ${layout}: no strip`);
    for (const id of ids) {
      const art = svg.match(new RegExp(`data-uc="${id}"[\\s\\S]*?</article>`))[0];
      const h5 = [...art.matchAll(/<h5>([^<]*)<\/h5>/g)].map((x) => x[1].trim().toLowerCase());
      for (const label of ['problem/opportunity', 'solution', 'benefits']) assert.ok(h5.includes(label), `${id}: ${label} heading (layout ${layout}): ${h5}`);
      assert.ok(h5.some((l) => l.startsWith('value')) && /class="stake"/.test(art), `${id}: Value box (layout ${layout})`);
    }
  }
});

// REQ-593 L5g task 4: the graphic of each infographic box fills the box evenly, no tall empty gap between the text and the graphic.
test('REQ-593 L5g: each infographic box is filled evenly (no gap over 28 px between its text and its graphic, nor under the graphic)', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const p = agentPdf.agentPdfPages(ARGS).find((x) => x.kind === 'infographic');
    await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
    await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
    const gaps = await page.evaluate(() => [...document.querySelectorAll('.igbox')].map((b) => {
      const g = b.querySelector('.iggfx').getBoundingClientRect(); const kids = [...b.querySelector('.iggfx').children].map((e) => e.getBoundingClientRect());
      const prev = [...b.children].filter((e) => !e.classList.contains('iggfx')).map((e) => e.getBoundingClientRect().bottom);
      return { k: b.dataset.ig, above: Math.round(Math.min(...kids.map((r) => r.top)) - Math.max(...prev)), below: Math.round(g.bottom - Math.max(...kids.map((r) => r.bottom))) };
    }));
    for (const x of gaps) { assert.ok(x.above <= 28, `${x.k}: ${x.above}px empty above the graphic`); assert.ok(x.below <= 28, `${x.k}: ${x.below}px empty under the graphic`); }
  } finally { await browser.close(); }
});
