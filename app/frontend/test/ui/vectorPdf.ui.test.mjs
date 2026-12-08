// REQ-503 (C47-CUJ-B-BUG-14b): a PDF in a language the standard fonts spell (English) is written as vector text pages; the cjkpdf change had left
// the Unicode-layer lines in pdfFromVectorPages, so every vector PDF threw a ReferenceError (images, rtl).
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

test('REQ-503: an English PDF is built as vector text pages without error', { timeout: 180000 }, async () => {
  const ui = await openUi('results', REVIEW_STATE, '', {});
  try {
    const args = { businessName: 'Retail Co', useCases: base.slice(0, 3), values: {}, language: 'English', date: '2026-12-08', foundations: [], summary: ['Churn'] };
    const out = await ui.page.evaluate(async (a) => {
      const { buildAgentPdf } = await import('/src/lib/docgen/agentPdf.js');
      const { svgToPng } = await import('/src/lib/generateDocs.js');
      try { return { n: (await buildAgentPdf(a, svgToPng)).length }; } catch (e) { return { err: String(e) }; }
    }, args);
    assert.equal(out.err, undefined, `buildAgentPdf threw: ${out.err}`);
    assert.ok(out.n > 1000);
  } finally { await ui.close(); }
});
