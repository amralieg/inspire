// REQ-C47-CUJ-B-BUG-14 (D06 PDF brief drew "?" for letters outside WinAnsi) is covered here.
// REQ-503 (C47-CUJ-B-BUG-14): a PDF in a language whose script the standard PDF fonts can't draw (Japanese, Russian, ...) never shows "?" for its letters:
// its pages are pictures and its text layer holds the real letters (a ToUnicode map), not "?".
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
const CASES = [
  { language: 'Japanese', name: '顧客離反の予測', biz: '小売事業', letter: '離' },
  { language: 'Russian', name: 'Прогноз оттока клиентов', biz: 'Розничная торговля', letter: 'к' },
];

for (const c of CASES) {
  test(`REQ-503: the ${c.language} PDF has no "?" for letters and a Unicode text layer`, { timeout: 180000 }, async () => {
    const ui = await openUi('results', REVIEW_STATE, '', {});
    try {
      const args = { businessName: c.biz, useCases: base.slice(0, 3).map((u, i) => ({ ...u, Name: `${c.name} ${i + 1}` })), values: {}, language: c.language, date: '2026-12-08', foundations: [], summary: [c.name] };
      const out = await ui.page.evaluate(async (a) => {
        const { buildAgentPdf } = await import('/src/lib/docgen/agentPdf.js');
        const { svgToPng } = await import('/src/lib/generateDocs.js');
        const bytes = await buildAgentPdf(a, svgToPng);
        let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return s;
      }, args);
      assert.ok(out.startsWith('%PDF'));
      assert.ok(/\/Subtype \/Image/.test(out), 'the pages are pictures');
      assert.ok(!/\((?:\\\d{3}|[^)\\])*\?{3,}(?:\\\d{3}|[^)\\])*\)\s*Tj/.test(out), 'no run of "?" stands in for letters in a text string');
      const map = out.match(/beginbfchar([\s\S]*?)endbfchar/g)?.join('') || '';
      assert.ok(map.toUpperCase().includes(`<${c.letter.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}>`), `the text layer maps ${c.letter} back to Unicode`);
    } finally { await ui.close(); }
  });
}
