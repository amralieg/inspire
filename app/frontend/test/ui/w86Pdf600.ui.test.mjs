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
