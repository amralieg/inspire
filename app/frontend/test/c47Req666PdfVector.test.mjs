// c47 REQ-666, REQ-563: the infographic PDF has a text layer (use case names and its headings), no page is one picture, and every page uses the brand fonts and colours.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { infographicPdf, modelFor } from '../src/lib/generateDocs.js';
import { winAnsi } from '../src/lib/docgen/pdfDoc.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { trackingIdOf } from '../src/lib/useCaseFields.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = show.inspire['GET /api/inspire/results?session_id=2001'].body.results.domains.flatMap((d) => d.use_cases);
const SUMMARY = ['Retail sells through stores and the web.'];

test('c47 REQ-666: every page of the infographic PDF is text and shapes, with the use case names as text', async () => {
  const rasterize = async () => { throw new Error('a page was drawn as a picture'); };
  const options = defaultDocOptions('English');
  const m = modelFor({ businessName: 'Retail', useCases: rows, values: {}, options, language: 'English', ids: rows.map(trackingIdOf), translated: null, summary: SUMMARY, foundations: [] });
  const bytes = await infographicPdf(m, resolveTheme('original', 'databricks', '', 'light'), { businessName: 'Retail', useCases: rows, values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: SUMMARY, translated: null }, rasterize);
  const raw = Buffer.from(bytes).toString('latin1');
  const pages = [...raw.matchAll(/\/Type \/Page \/Parent[^\n]*?\/Contents (\d+) 0 R/g)];
  assert.ok(pages.length >= 1, 'the PDF has pages');
  assert.ok(!/\/Subtype \/Image/.test(raw), 'no picture object in the PDF');
  const inflate = (id) => { const at = raw.indexOf(`\n${id} 0 obj`); const s = raw.indexOf('stream\n', at) + 7; return zlib.inflateSync(Buffer.from(raw.slice(s, raw.indexOf('endstream', s)), 'latin1')).toString('latin1'); };
  for (const [, id] of pages) {
    const c = inflate(id);
    assert.match(c, /\) Tj/, 'each page has a text layer');
    assert.ok(!/ Do\b/.test(c), 'no page paints a picture');
    assert.ok(/ re | m /.test(c) && / f\b/.test(c), 'each page draws shapes');
  }
  const shown = pages.map(([, id]) => inflate(id)).join('\n');
  const text = [...shown.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((x) => x[1]).join('\n');
  for (const u of rows.slice(0, 3)) assert.ok(text.includes(winAnsi(String(u.Name || u.name).split(/\s+/).slice(0, 2).join(' ')).text), 'a use case name is searchable text');
  assert.ok(/\/BaseFont \/Helvetica-Bold/.test(raw) && !/\/FontFile/.test(raw), 'the standard brand fonts, no font swapped per page');
});
