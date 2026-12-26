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
  // REQ-666 supersedes the raster-first step: with a layout no page is drawn as a picture, so no scale is used.
  assert.deepEqual([...scales], [], 'no page is drawn as a picture when a layout is there (REQ-666: vector first)');
  assert.equal(new TextDecoder('latin1').decode(bytes.subarray(0, 8)), '%PDF-1.4');
  assert.equal(pdfText(bytes).split('Vector page text').length - 1, PAGES, 'the text of every page is in the file as text');
});

// REQ-666 (supersedes the C33 must-keep "under the cap is drawn once, at 200 DPI"): the PDF is vector even under the cap.
test('REQ-666: the PDF is vector under the cap too: no page is a picture, every page text is selectable', async () => {
  const calls = [];
  const bytes = await buildAgentPdf(ARGS, rasterOf(Math.round((CAP * 0.5) / PAGES), new Set()), { layout: layoutOf(calls) });
  assert.doesNotMatch(Buffer.from(bytes).toString('latin1'), /\/Subtype \/Image/, 'a page is a picture (raster), not vector shapes and text');
  assert.equal(pdfText(bytes).split('Vector page text').length - 1, PAGES, 'the text of every page is real selectable text');
});

// REQ-668: one page per use case, a separator page and a one-page summary per domain, nothing spills to a second page.
test('REQ-668: exactly one page per use case, two pages per domain (separator, summary), every page within its height', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  const cards = pages.filter((p) => p.kind === 'cards');
  assert.equal(cards.length, rows.length, `${cards.length} use case pages for ${rows.length} use cases`);
  for (const p of cards) assert.equal(new Set([...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((m) => m[1])).size, 1, 'a use case page holds one use case');
  const domains = new Set(rows.map((r) => r['Business Domain'])).size;
  assert.equal(pages.filter((p) => p.kind === 'domain').length, 2 * domains, `separator and summary pages for ${domains} domains`);
  const spill = pages.filter((p) => !p.bleed && p.used > p.room);
  assert.equal(spill.length, 0, `${spill.length} pages spill past their height`);
});
// c30 pdfK (T-593-D1-01, T-668-01): a domain separator page is full bleed (the dark band covers the whole page, no white void, the footer sits on the band).
test('c30 pdfK: every domain separator page is a full-bleed page whose band fills the page', () => {
  const seps = agentPdf.agentPdfPages(ARGS).filter((p) => p.kind === 'domain' && /class="opener sep"/.test(p.svg));
  assert.ok(seps.length > 0, 'no separator page');
  for (const p of seps) assert.ok(/<div xmlns="http:\/\/www.w3.org\/1999\/xhtml" class="[^"]*\bbleed\b/.test(p.svg) && /class="ftr"/.test(p.svg), 'a separator page is not full bleed with its footer on the band');
});

// REQ-668 (long text): a use case whose every text is very long still takes exactly one page, never a continuation page.
test('REQ-668: a use case with very long texts is still exactly one page', () => {
  const long = (v) => (typeof v === 'string' && v.length > 20 ? Array(40).fill(v).join(' ') : v);
  const fat = rows.slice(0, 3).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, long(v)])));
  const pages = agentPdf.agentPdfPages({ ...ARGS, useCases: fat });
  const cards = pages.filter((p) => p.kind === 'cards');
  assert.equal(cards.length, fat.length, `${cards.length} use case pages for ${fat.length} long use cases`);
  assert.equal(cards.filter((p) => p.used > p.room).length, 0, 'a long use case page spills past its height');
});

// REQ-808, REQ-820: the executive summary is five labelled paragraphs (opportunity, story, what Inspire did, where to start, next step) and fits one page.
test('REQ-808: the executive summary is one page with its five labelled paragraphs', () => {
  const ex = agentPdf.agentPdfPages(ARGS).filter((p) => p.kind === 'exec');
  assert.equal(ex.length, 1, `${ex.length} executive summary pages`);
  const text = agentPdf.pageTextLines(ex[0].svg).join('\n');
  for (const heading of [/The opportunity\./, /The story\./, /What go\/inspire did\./, /Where to start\./, /Next step\./]) assert.match(text, heading, `executive summary has no ${heading}`);
  assert.ok(ex[0].used <= ex[0].room, 'the executive summary is taller than one page');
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
  const nyc = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/nyctaxi.json.br'))));
  const args = await pdfArgs(nyc);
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
  assert.equal(pages.at(-2).kind, 'infographic', 'comes before the closing page (RC2-W4-04 spec sync: was appended last)');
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
  assert.equal(agentPdf.agentPdfPages({ ...ARGS, includeInfographic: true }).at(-2).kind, 'infographic');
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

// RC2-W4-02/03/04/06 (rc.2 run feedback 03): a REAL run writes far longer texts than the recorded demo (Solution and Benefits of 900 to 1100 characters,
// a Priority alignment of 800 with a model marker in it). The page held none of it: text ran over the footer, the Value part never showed.
// The fixture is generic: two use cases with the lengths of the real run (taken from its xlsx), no business names.
const LONG = (s, n) => Array.from({ length: n }, (_, i) => s.replace('#', String(i + 1))).join(' ');
const longUc = (id, domain, name, extra = {}) => ({
  No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'Analysis', type: 'Opportunity', 'Analytics Technique': 'Decomposition',
  Statement: `Teams cannot attribute period-over-period ${'totalPrice'} changes to price, volume, or mix shifts, making it impossible to assign accountability.`,
  Solution: LONG('Step # splits the period into two equal parts, then computes each effect from unit price, quantity and product, joined to the location table to add context such as name and size.', 5),
  'Business Value': LONG('Benefit # gives the manager a structured bridge that separates how much of the change came from price movement, from quantity shifts and from mix, which replaces guesswork with a quantified decomposition.', 5),
  Beneficiary: 'Finance Manager', Sponsor: 'Chief Financial Officer',
  'Business Priority Alignment': "[ASSUMPTION inferred from the business name 'Acme Retail' only, not evidenced by the metadata] Near-term priorities likely include: understanding sales performance across locations using the transactions data, analyzing customer demographics and purchasing patterns from the customers table, evaluating location-level profitability and operational consistency via the locations table, and establishing baseline analytics and reporting capabilities to inform operational and strategic decisions. Specific named priorities are UNKNOWN FROM METADATA.",
  'Strategic Goals Alignment': 'Enable Data-Driven Decisions, Increase Revenue', 'Tables Involved': 'main.s.orders, main.s.customers',
  Quality: 'Ultra High', 'Quality Score': 4.5, 'Inspire Score': 8.9, elite_score: 8.1, bob_score: 8.4, Priority: 8.7, Value: 4.3, Feasibility: 4.4,
  use_case_kind: 'forecast', kind_label: 'Forecast', kind_family_label: 'Predict', serving_summary: 'A weekly bridge per location', method_summary: 'Decomposition of the change into price, volume and mix effects',
  KPIs: [{ name: 'Total Revenue', direction: 'increase', unit: 'currency' }, { name: 'Average Unit Price', direction: 'maintain', unit: 'currency' }],
  'Expected Key Results': [{ statement: 'Deliver a variance driver bridge per location each reporting period from the current value to a target set once the current value is measured within a time frame the sponsor sets' }],
  notebook_path: `/Workspace/out/${id}.ipynb`, ...extra,
});
const LONG_ARGS = { businessName: 'Acme Retail', language: 'English', date: '2026-11-30', foundations: [], summary: ['Acme sells through stores.'],
  useCases: [longUc('N01-U01', 'Finance', 'Decompose Revenue Variance by Driver'), longUc('N02-U01', 'Customer', 'Find Duplicate Customer Records', { 'Business Priority Alignment': 'Increase Revenue' })],
  values: { 'N01-U01': { amount: 326841, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'Acting on revenue variance returns about 0.3M a year once it runs every week.',
    yearly: [1, 2, 3].map((y) => ({ year: y, low: 100000 * y, likely: 130000 * y, high: 160000 * y })), factors: [{ name: 'Margin kept', share: 0.6, formula: 'a x b' }, { name: 'Cost avoided', share: 0.4, formula: 'c x d' }] } } };
const flatText = (svg) => svg.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ');

test('RC2-W4-02 W4-03: a use case with the long texts of a real run keeps every word inside the page (or on a next page), shows a Value part, and every page is 55% filled', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const pages = agentPdf.agentPdfPages(LONG_ARGS);
    const mine = pages.filter((p) => /<article[^>]*data-uc="AI01-UC01"|data-uc="AI01-UC01"/.test(p.svg));
    assert.ok(mine.length >= 1, 'the long use case has page(s)');
    const alltext = mine.map((p) => flatText(p.svg)).join(' ');
    assert.equal(mine.length, 1, 'REQ-668: the long use case is exactly one page (a text over the card limit is cut at a word)');
    assert.ok(alltext.includes('Deliver a variance driver bridge'), 'the first words of the card are printed');
    assert.ok(mine.some((p) => />\s*Value\s*<\/h5>/.test(p.svg)), 'a Value heading');
    assert.ok(mine.some((p) => /Acting on revenue variance returns/.test(p.svg)), 'the value text');
    const none = pages.filter((p) => /data-uc="AI02-UC01"/.test(p.svg)).map((p) => p.svg).join('');
    assert.match(none, />\s*Value\s*<\/h5>[\s\S]*?Value not calculated yet/, 'a use case with no value says so under its Value heading');
    const bad = [];
    for (const [i, p] of pages.entries()) {
      await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const r = await page.evaluate(() => {
        const ct = document.querySelector('.content'); const cb = ct.getBoundingClientRect();
        let low = cb.top; let over = 0;
        for (const e of ct.querySelectorAll('*:not(svg *):not(svg)')) { const b = e.getBoundingClientRect(); if (!b.height) continue; low = Math.max(low, b.bottom); if (b.bottom > cb.bottom + 1) over += 1; }
        const card = document.querySelector('.content .uc'); const clipped = card ? card.scrollHeight > card.clientHeight + 2 : false;
        return { fill: (low - cb.top) / cb.height, over, clipped, bleed: document.querySelector('.ap').classList.contains('bleed'), over2: ct.scrollHeight > ct.clientHeight + 2 };
      });
      if (r.bleed) continue;
      if (r.fill < 0.55) bad.push(`p${i + 1} ${p.kind} fill ${Math.round(r.fill * 100)}%`);
      if (r.over || r.clipped || r.over2) bad.push(`p${i + 1} ${p.kind} overflows`);
    }
    assert.deepEqual(bad, []);
  } finally { await browser.close(); }
});

// c30 pdfK (T-DOC-09/14, REQ-549/563): a use case page whose side panel and value story are long still keeps its value box above the footer, prints no U+2197 arrow
// (the PDF font has no glyph for it, it showed as a question mark) and lets no word break with a hyphen of its own (hyphens: auto split words mid-word).
test('c30 pdfK: a use case page with long panel facts and a long value story keeps the value box above the footer, no arrow glyph, no automatic hyphens', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const long = (s) => LONG(s, 12);
    const uc = longUc('M01-U01', 'Finance', 'Optimize Product Pricing', { 'Strategic Goals Alignment': long('Goal # only find use cases that are applicable to this business'), 'Business Priority Alignment': long('Near-term priorities likely include understanding sales transaction patterns #'), Beneficiary: long('Pricing Manager #') });
    const args = { ...LONG_ARGS, useCases: [uc], values: { 'M01-U01': { ...LONG_ARGS.values['N01-U01'], story: long('Acting on pricing returns about 0.3M a year at full ramp and today it is not in place yet #.'), basis: long('Calculated from the saved value answers #') } } };
    const pages = agentPdf.agentPdfPages(args).filter((p) => p.kind === 'cards');
    assert.equal(pages.length, 1);
    assert.doesNotMatch(pages[0].svg, /\u2197/);
    await page.setContent(`<html><body style="margin:0">${pages[0].svg}</body></html>`);
    await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
    const r = await page.evaluate(() => {
      const ftr = document.querySelector('.ftr').getBoundingClientRect(); const box = document.querySelector('.stake'); const ct = document.querySelector('.content').getBoundingClientRect();
      const hy = [...document.querySelectorAll('.uc p, .uc li, .uc td')].filter((e) => getComputedStyle(e).hyphens === 'auto').length;
      return { stakeBottom: box ? box.getBoundingClientRect().bottom : 0, ftrTop: ftr.top, ctBottom: ct.bottom, hy };
    });
    assert.ok(r.stakeBottom <= r.ctBottom + 1 && r.stakeBottom <= r.ftrTop, `the value box ends at ${r.stakeBottom}, the footer starts at ${r.ftrTop}`);
    assert.equal(r.hy, 0, `${r.hy} elements break words with automatic hyphens`);
  } finally { await browser.close(); }
});

// c30 docK (RC11KF-K24aa-03): an unvalued use case page with long texts and a "Value not measured yet" estimate kept its last value block above the footer rule (the fit let a card of 1.3 x the room through, it ran 8% over).
test('c30 docK: an unvalued use case page with long texts ends every block above the footer rule', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const long = (s) => LONG(s, 12);
    const ve = JSON.stringify({ status: 'not measured yet', text: 'Value not measured yet: measure sum of totalprice per franchise over a time window and so on.' });
    const uc = longUc('M01-U01', 'Finance', 'Optimize Product Pricing', { value_estimate: ve, 'Strategic Goals Alignment': long('Goal # only find use cases that are applicable to this business'), 'Business Priority Alignment': long('Near-term priorities likely include understanding sales transaction patterns #'), Beneficiary: long('Pricing Manager #'),
      KPIs: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ name: `sum of totalprice per franchise location metric across all regions ${i}`, direction: 'increase', unit: 'currency' })) });
    const pages = agentPdf.agentPdfPages({ ...LONG_ARGS, useCases: [uc], values: {} }).filter((p) => p.kind === 'cards');
    assert.equal(pages.length, 1);
    await page.setContent(`<html><body style="margin:0">${pages[0].svg}</body></html>`);
    await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
    const r = await page.evaluate(() => ({ ftrTop: document.querySelector('.ftr').getBoundingClientRect().top, bottom: Math.max(...[...document.querySelectorAll('.uc *')].map((e) => e.getBoundingClientRect().bottom)), est: document.body.innerText.includes('not measured yet') }));
    assert.ok(r.est, 'the value estimate prints');
    assert.ok(r.bottom <= r.ftrTop, `the last block ends at ${r.bottom}, the footer starts at ${r.ftrTop}`);
  } finally { await browser.close(); }
});

test('RC2-W4-04: the At a glance page comes before the closing page (the PPTX order)', () => {
  const kinds = agentPdf.agentPdfPages(LONG_ARGS).map((p) => p.kind);
  assert.ok(kinds.indexOf('infographic') > 0 && kinds.indexOf('infographic') < kinds.indexOf('closing'), kinds.join(','));
  assert.equal(kinds.at(-1), 'closing');
});

test('RC2-W4-06: no model marker prints in the PDF', () => {
  const t = agentPdf.agentPdfPages(LONG_ARGS).map((p) => flatText(p.svg)).join(' ');
  assert.doesNotMatch(t, /ASSUMPTION|UNKNOWN FROM METADATA|\[ESTIMATE/);
  assert.doesNotMatch(t, /totalPrice/);
  assert.match(t, /total price/);
});

// c25_export (REQ-620): all 600 use cases selected -> the catalog PDF is 724 pages with two charts each (measured in a real browser: 9.4 MiB, "Pick fewer use cases").
// The charts of the vector PDF are drawn at the scale that keeps the file under the cap.
test('c25_export (must-fail before): the catalog PDF of 600 use cases is written as vectors under the cap, its charts drawn smaller when there are many pages', async () => {
  const many = Array.from({ length: 600 }, (_, i) => ({ ...rows[i % rows.length], No: `P${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String((i % 20) + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}` }));
  const args = { ...ARGS, useCases: many };
  const pages = agentPdfSvgs(args).length;
  assert.ok(pages > 600, `the PDF has ${pages} pages`);
  const imageScales = new Set();
  const raster = async (svg, scale = 1, { type = 'image/png' } = {}) => {
    if (type === 'image/png') return { dataUrl: 'data:image/png;base64,AAAA', type, width: 100, height: 100 };
    if (scale !== 2.1) imageScales.add(scale);
    const n = scale === 2.1 ? 85000 : Math.round(6600 * (scale / 2) ** 2); // a chart at scale 2 is about 6.6 KB, as measured
    return { dataUrl: `data:image/jpeg;base64,${Buffer.alloc(n, 0x41).toString('base64')}`, type: 'image/jpeg', width: 1134, height: 1134 };
  };
  const layout = async () => ({ w: 794, h: 1123, ops: [1, 2].map((k) => ({ t: 'image', x: 40, y: 80 * k, w: 567, h: 567, svg: '<svg width="567" height="567"/>' })) });
  const bytes = await buildAgentPdf(args, raster, { layout });
  assert.ok(bytes.length <= CAP, `the PDF is ${bytes.length} bytes, over the ${CAP} the save route takes`);
  assert.ok([...imageScales].every((s) => s < 2), `the charts were drawn at ${[...imageScales]}`);
});

test('c165 pdffit2: the page CSS ends both font stacks in a size-adjusted DejaVu face, so the card model fits a machine with no Helvetica-width font', () => {
  const css = agentPdf.agentPdfCss({ rtl: false, latinDisplay: true });
  assert.match(css, /font-family: "Inspire Sans Fit"; src: local\("DejaVu Sans"\)[^}]*size-adjust: 90%/);
  assert.match(css, /font-family: "Inspire Serif Fit"; src: local\("DejaVu Serif"\)[^}]*size-adjust: 90%/);
  assert.match(css, /Arial, "Inspire Sans Fit", sans-serif/);
});
