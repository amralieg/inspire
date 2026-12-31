// REQ-624 (Amr "Inspire branding must be there"): go/inspire name and the Nova mark on the PDF, PPTX, Excel and infographic.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { BRAND_NAME, NOVA_SVG } from '../src/lib/brand.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx, agentPptxSlides } from '../src/lib/docgen/agentPptx.js';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';
import { ARGS, ROWS, flat } from './c27x_fixture.mjs';

test('REQ-624: the product is go/inspire with a Nova mark, never "Databricks Inspire AI"', () => {
  assert.equal(BRAND_NAME, 'go/inspire');
  assert.match(NOVA_SVG, /^<svg[\s\S]*<\/svg>\s*$/);
});

test('REQ-624: the PDF names go/inspire on page 1 and on no page says Databricks Inspire AI', () => {
  const pages = agentPdfPages(ARGS);
  assert.ok(flat(pages[0].svg).includes('go/inspire'));
  assert.ok(pages.every((p) => !flat(p.svg).includes('Databricks Inspire AI')));
});

test('REQ-624: the deck cover names go/inspire and embeds the Nova image', async () => {
  const b = await buildAgentPptx(ARGS);
  const zip = await JSZip.loadAsync(b);
  assert.ok(Object.keys(zip.files).some((f) => /^ppt\/media\/.+\.(png|svg)$/.test(f)), 'ppt/media holds the mark');
  const ss = await agentPptxSlides(ARGS);
  assert.ok(JSON.stringify(ss[0]).includes('go/inspire'), 'cover names go/inspire');
});

test('REQ-624: the use case infographic footer says go/inspire', () => {
  for (const orientation of ['landscape', 'portrait']) assert.ok(flat(infographicFor(ROWS[0], { orientation, scenario: 'journey' })).includes('go/inspire'), orientation);
});
