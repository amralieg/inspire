// REQ-631 pin: the discovery cost saved is GREEN in every export, rendered (not only grep'd): strategy PDF value page, PPTX value slide, Excel Summary, score infographic.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx, agentPptxSlides } from '../src/lib/docgen/agentPptx.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { infographicSvg } from '../src/lib/docgen/docSvg.js';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { METRIC_HEX, SAVED_INK, METRIC_ON_DARK } from '../src/lib/metricStyle.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const VALUES = Object.fromEntries(ROWS.slice(0, 4).map((r, i) => [r.No, { amount: 103200 * (i + 1), currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const IN = { ...ARGS, values: VALUES };
const GREEN = METRIC_HEX.saved.toUpperCase();

test('PDF: the Discovery cost saved card on the value page is green', () => {
  const card = agentPdfPages(IN).filter((p) => p.kind === 'value').map((p) => p.svg).join('').match(/<h4 style="[^"]*">[^<]*<\/h4>/g) || [];
  const mine = card.filter((h) => new RegExp(`border-left:4px solid ${GREEN}`, 'i').test(h));
  assert.equal(mine.length, 1, `one green-edged saved card, got ${card.join(' | ')}`);
  assert.ok(mine[0].includes(`color:${SAVED_INK}`), 'its title uses the readable saved green');
});

test('PPTX: the Discovery cost saved line on the value slide is green', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...IN, theme: resolveTheme('original', 'databricks', '', 'light') }));
  const i = agentPptxSlides(IN).findIndex((s) => s.kind === 'value');
  const xml = await zip.file(`ppt/slides/slide${i + 1}.xml`).async('string');
  const sp = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).find((s) => /hours, /.test(s));
  assert.ok(sp, 'the saved line (hours, amount, rate) is on the value slide');
  assert.equal((sp.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/) || [])[1], GREEN.slice(1));
});

test('Excel: the Summary Discovery cost saved amount is green', async () => {
  const model = buildDocModel({ businessName: 'B', useCases: [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', 'Inspire Score': 8.6 }], values: {}, options: { languages: ['English'] } });
  model.consultant = { amount: 24000, hours: 96, currency: 'USD' };
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await buildXlsx(model, DEFAULT_EXCEL_COLUMNS, null, [])).arrayBuffer());
  const s = wb.getWorksheet('Summary');
  assert.equal(s.getCell('A10').value, 'Discovery cost saved');
  assert.equal(s.getCell('B10').font?.color?.argb, `FF${GREEN.slice(1)}`);
});

test('Infographic: the Discovery cost saved tile is drawn green in every design', () => {
  const m = buildDocModel({ businessName: 'B', useCases: ROWS.slice(0, 4), values: VALUES, options: { languages: ['English'] }, summary: ARGS.summary });
  m.consultant = { amount: 24000, hours: 96, currency: 'USD' };
  for (const style of ['original', 'editorial_ink', 'bold', 'consulting']) {
    for (const views of [null, buildAgentModel(IN).ranked]) { // views = the download path (the original design then draws the poster)
      const svg = infographicSvg(m, resolveTheme(style, 'databricks', '', 'light'), views);
      const tag = `${style}${views ? ' (download)' : ''}`;
      const tile = svg.match(/<text[^>]*\bfill="(#\w{6})"[^>]*>\s*<tspan[^>]*>\$24K</); // the saved figure itself ($24K, set above)
      assert.ok(tile, `${tag}: the saved tile is drawn`);
      assert.ok([GREEN, SAVED_INK.toUpperCase(), METRIC_ON_DARK.saved.toUpperCase()].includes(tile[1].toUpperCase()), `${tag}: the saved figure is green, got ${tile[1]}`);
    }
  }
});
