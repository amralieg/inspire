// REQ-806 (W86): the strategy/catalog PDF of a 600 use case run is built by the real browser (layout, charts, jsPDF) in under 20 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const base = show.inspire['GET /api/inspire/results?session_id=2001'].body.results.domains.flatMap((d) => d.use_cases);
const N = 600;
const useCases = Array.from({ length: N }, (_, i) => ({ ...base[i % base.length], No: `P${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String((i % 20) + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}` }));
const values = Object.fromEntries(useCases.map((r, i) => [r.No, { amount: 500000 + i * 1000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'Acting on it returns a yearly gain.',
  yearly: [1, 2, 3].map((year) => ({ year, low: 1e5 * year, likely: 2e5 * year, high: 3e5 * year })), factors: [] }]));
const ARGS = { businessName: 'Retail', useCases, values, language: 'English', date: '2026-12-06', foundations: [], summary: ['Retail sells through stores and the web.'] };
const BUDGET_MS = +(process.env.W86_BUDGET_MS || 20000);

test('REQ-806: the PDF of 600 use cases is built by the browser in under 20 s and stays under the save cap', { timeout: 180000 }, async () => {
  const ui = await openUi('results', REVIEW_STATE, '', {});
  try {
    const out = await ui.page.evaluate(async (args) => {
      const { buildAgentPdf } = await import('/src/lib/docgen/agentPdf.js');
      const { svgToPng } = await import('/src/lib/generateDocs.js');
      let frames = 0; const mk = document.createElement.bind(document); document.createElement = (n, ...r) => { if (String(n).toLowerCase() === 'iframe') frames += 1; return mk(n, ...r); };
      const t = performance.now();
      const bytes = await buildAgentPdf(args, svgToPng);
      return { ms: Math.round(performance.now() - t), size: bytes.length, frames, left: document.querySelectorAll('iframe').length, head: String.fromCharCode(...bytes.slice(0, 4)) };
    }, ARGS);
    console.log(`W86 pdf600: ${out.ms} ms, ${out.size} bytes`);
    assert.equal(out.head, '%PDF');
    assert.ok(out.size < 8 * 1024 * 1024, `the PDF is ${out.size} bytes`);
    assert.ok(out.frames <= 1, `${out.frames} layout frames were made for the pages`);
    assert.equal(out.left, 0, 'no layout frame is left behind');
    assert.ok(out.ms < BUDGET_MS, `the PDF took ${out.ms} ms`);
  } finally { await ui.close(); }
});

// REQ-806 (pdfLayout redesign): the layout before the redesign (pdfLayoutW86Reference.js) and the current one read the same 600 use case pages in
// the same page, taking turns, three times each (the fastest of each counts, so a busy machine slows both alike).
const REFERENCE = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'pdfLayoutW86Reference.js'), 'utf8');
let compared = null;
const compare = () => (compared ??= (async () => {
  const ui = await openUi('results', REVIEW_STATE, '', {});
  try {
    return await ui.page.evaluate(async ({ args, reference }) => {
      const { agentPdfPages, LAYOUT_PASS } = await import('/src/lib/docgen/agentPdf.js');
      const { domLayout } = await import('/src/lib/docgen/pdfLayout.js');
      const before = (await import(URL.createObjectURL(new Blob([reference], { type: 'text/javascript' })))).domLayout;
      const svgs = agentPdfPages(args).map((p) => p.svg);
      // each layout as buildAgentPdf calls it: in passes of LAYOUT_PASS pages when it can lay out many, else one page at a time
      const read = async (make) => {
        const layout = make(document); const pages = []; const t = performance.now();
        try {
          if (layout.many && LAYOUT_PASS) for (let at = 0; at < svgs.length; at += LAYOUT_PASS) pages.push(...(await layout.many(svgs.slice(at, at + LAYOUT_PASS))));
          else for (const svg of svgs) pages.push(await layout(svg));
        } finally { layout.done(); }
        return { ms: performance.now() - t, pages: pages.map((p) => JSON.stringify(p)) };
      };
      const runs = { before: [], now: [] };
      for (let i = 0; i < 3; i += 1) { runs.before.push(await read(before)); runs.now.push(await read(domLayout)); }
      const a = runs.before[0].pages; const b = runs.now[0].pages;
      return { n: svgs.length, nBefore: a.length, nNow: b.length, firstDiff: a.findIndex((p, i) => p !== b[i]), kinds: svgs.map((s) => /data-kind="([^"]*)"/.exec(s)?.[1]),
        beforeMs: Math.round(Math.min(...runs.before.map((r) => r.ms))), nowMs: Math.round(Math.min(...runs.now.map((r) => r.ms))) };
    }, { args: ARGS, reference: REFERENCE });
  } finally { await ui.close(); }
})());

test('REQ-806 (must keep): every page of the 600 use case PDF is laid out as before the redesign: the same pages, in the same order, with the same boxes, text and links', { timeout: 180000 }, async () => {
  const out = await compare();
  assert.ok(out.n > N, `${out.n} pages for ${N} use cases`);
  assert.equal(out.nNow, out.n, 'one layout per page');
  assert.equal(out.nBefore, out.n);
  assert.equal(out.firstDiff, -1, `page ${out.firstDiff + 1} (${out.kinds[out.firstDiff]}) is laid out differently`);
});

test('REQ-806 (must fail before the redesign): the layout reads the 600 use case pages in at most 85% of the time the layout before it takes', { timeout: 180000 }, async () => {
  const out = await compare();
  console.log(`W86 layout600: ${out.nowMs} ms, before the redesign ${out.beforeMs} ms`);
  assert.ok(out.nowMs <= out.beforeMs * 0.85, `the layout took ${out.nowMs} ms, the layout before the redesign ${out.beforeMs} ms`);
});

// REQ-1257: the layout one commit before the passes redesign (pdfLayoutW86ParentReference.js) and the current one read the same pages: same output, and the current one is at most 90% of the time.
const PARENT = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'pdfLayoutW86ParentReference.js'), 'utf8');
let comparedParent = null;
const compareParent = () => (comparedParent ??= (async () => {
  const ui = await openUi('results', REVIEW_STATE, '', {});
  try {
    return await ui.page.evaluate(async ({ args, reference }) => {
      const { agentPdfPages, LAYOUT_PASS } = await import('/src/lib/docgen/agentPdf.js');
      const { domLayout } = await import('/src/lib/docgen/pdfLayout.js');
      const before = (await import(URL.createObjectURL(new Blob([reference], { type: 'text/javascript' })))).domLayout;
      const svgs = agentPdfPages(args).map((p) => p.svg);
      const read = async (make) => {
        const layout = make(document); const pages = []; const t = performance.now();
        try {
          if (layout.many && LAYOUT_PASS) for (let at = 0; at < svgs.length; at += LAYOUT_PASS) pages.push(...(await layout.many(svgs.slice(at, at + LAYOUT_PASS))));
          else for (const svg of svgs) pages.push(await layout(svg));
        } finally { layout.done(); }
        return { ms: performance.now() - t, pages: pages.map((p) => JSON.stringify(p)) };
      };
      const runs = { before: [], now: [] };
      for (let i = 0; i < 3; i += 1) { runs.before.push(await read(before)); runs.now.push(await read(domLayout)); }
      const a = runs.before[0].pages; const b = runs.now[0].pages;
      return { firstDiff: a.length === b.length ? a.findIndex((p, i) => p !== b[i]) : 0, beforeMs: Math.round(Math.min(...runs.before.map((r) => r.ms))), nowMs: Math.round(Math.min(...runs.now.map((r) => r.ms))) };
    }, { args: ARGS, reference: PARENT });
  } finally { await ui.close(); }
})());

test('REQ-1257 (fails on the parent of the passes commit): the layout is laid out the same as its parent and takes at most 90% of the parent time', { timeout: 180000 }, async () => {
  const out = await compareParent();
  console.log(`REQ-1257 layout600: ${out.nowMs} ms, parent ${out.beforeMs} ms`);
  assert.equal(out.firstDiff, -1, 'a page is laid out differently from the parent');
  assert.ok(out.nowMs <= out.beforeMs * 0.9, `the layout took ${out.nowMs} ms, the parent ${out.beforeMs} ms`);
});

test('REQ-1257 (fails on the parent of the passes commit): the layout lays out a pass of pages together and each page comes out as when laid out alone', { timeout: 180000 }, async () => {
  const ui = await openUi('results', REVIEW_STATE, '', {});
  try {
    const out = await ui.page.evaluate(async (args) => {
      const { agentPdfPages, LAYOUT_PASS } = await import('/src/lib/docgen/agentPdf.js');
      const { domLayout } = await import('/src/lib/docgen/pdfLayout.js');
      const svgs = agentPdfPages(args).slice(0, 16).map((p) => p.svg);
      const layout = domLayout(document);
      const alone = [];
      try { for (const svg of svgs) alone.push(JSON.stringify(await layout(svg))); } finally { layout.done(); }
      const together = domLayout(document);
      let many = null;
      try { many = typeof together.many === 'function' ? (await together.many(svgs)).map((p) => JSON.stringify(p)) : null; } finally { together.done(); }
      return { pass: LAYOUT_PASS ?? null, hasMany: many !== null, count: svgs.length, same: many ? many.every((p, i) => p === alone[i]) && many.length === alone.length : false };
    }, ARGS);
    assert.ok(out.pass > 1, `LAYOUT_PASS is ${out.pass}`);
    assert.ok(out.hasMany, 'the layout has no many() for a pass of pages');
    assert.equal(out.count, 16);
    assert.ok(out.same, 'a page laid out in a pass differs from the same page laid out alone');
  } finally { await ui.close(); }
});
