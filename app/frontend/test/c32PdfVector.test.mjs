// c32_pdf1 (REQ-666, Amr: "PDF generated is all images, pixalised, not high quality"): the infographic PDF and the strategy PDF are text and shapes,
// not page pictures. Checked on the PDF bytes: the content streams hold the use case titles as visible text (Tj, no invisible 3 Tr layer),
// no Image XObject is as wide as half a page, and the file is no bigger than the raster file was (1,549,081 bytes infographic, 3,538,958 strategy).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildAgentPdf } from '../src/lib/docgen/agentPdf.js';
import { infographicPdf, modelFor } from '../src/lib/generateDocs.js';
import { winAnsi } from '../src/lib/docgen/pdfDoc.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { trackingIdOf } from '../src/lib/useCaseFields.js';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = show.inspire['GET /api/inspire/results?session_id=2001'].body.results.domains.flatMap((d) => d.use_cases);
const SUMMARY = ['Retail sells through stores and the web.'];
const ARGS = { businessName: 'Retail', useCases: rows, values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: SUMMARY };
const RASTER_BYTES = { infographic: 1549081, strategy: 3538958 };

// Every Flate content stream inflated, joined; plus the raw file text for the object dictionaries.
const streams = (bytes) => {
  const raw = Buffer.from(bytes).toString('latin1'); const out = [];
  for (let at = raw.indexOf('stream\n'); at >= 0; at = raw.indexOf('stream\n', at + 7)) {
    const end = raw.indexOf('endstream', at);
    try { out.push(zlib.inflateSync(Buffer.from(raw.slice(at + 7, end), 'latin1')).toString('latin1')); } catch { out.push(raw.slice(at + 7, end)); }
  }
  return { raw, content: out.join('\n') };
};
const wideImages = (raw) => {
  const page = Math.max(...[...raw.matchAll(/\/MediaBox \[0 0 ([\d.]+)/g)].map((m) => +m[1]));
  return [...raw.matchAll(/\/Subtype \/Image \/Width (\d+)/g)].map((m) => +m[1]).filter((w) => w > page * 0.5);
};
const assertVector = (bytes, label, budget) => {
  const { raw, content } = streams(bytes);
  assert.deepEqual(wideImages(raw), [], `${label}: a picture as wide as the page`);
  assert.ok(!/\/Subtype \/Image/.test(raw), `${label}: the PDF holds a picture`);
  assert.ok(!/ 3 Tr\b/.test(content), `${label}: the text is an invisible layer over a picture`);
  const shown = [...content.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((m) => m[1]).join('\n');
  for (const u of rows.slice(0, 5)) {
    const title = String(u.Name || u.name).split(/\s+/).slice(0, 2).join(' ');
    assert.ok(shown.includes(winAnsi(title).text), `${label}: the title "${title}" is not text in the PDF`);
  }
  assert.ok(bytes.length <= budget, `${label}: ${bytes.length} bytes, over ${budget}`);
};

test('c32 REQ-666: the infographic PDF is vector text and shapes, no page picture', async () => {
  let drawn = 0;
  const rasterize = async (svg, scale = 1, { type = 'image/png' } = {}) => {
    drawn += 1;
    const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg) || [];
    return { dataUrl: `data:${type};base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=`, width: Math.round(w * scale), height: Math.round(h * scale), type: 'image/jpeg' };
  };
  const options = defaultDocOptions('English');
  const m = modelFor({ businessName: 'Retail', useCases: rows, values: {}, options, language: 'English', ids: rows.map(trackingIdOf), translated: null, summary: SUMMARY, foundations: [] });
  const bytes = await infographicPdf(m, resolveTheme('original', 'databricks', '', 'light'), { ...ARGS, translated: null }, rasterize);
  assert.equal(drawn, 0, 'no page was drawn as a picture');
  assertVector(bytes, 'infographic', RASTER_BYTES.infographic);
});

test('c32 REQ-666: the strategy PDF drawn in a browser has vector charts, no picture', { timeout: 600000 }, async () => {
  const { chromium } = require('playwright');
  const { pageRasterize, pageLayout } = await import('../../scripts/showcasePdfs.mjs');
  const browser = await chromium.launch({ headless: true });
  try {
    const bytes = await buildAgentPdf(ARGS, pageRasterize(await browser.newPage()), { layout: await pageLayout(await browser.newPage()) });
    assertVector(bytes, 'strategy', RASTER_BYTES.strategy);
  } finally { await browser.close(); }
});
