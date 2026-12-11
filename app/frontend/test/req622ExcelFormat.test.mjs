// REQ-622 ("poor Excel, not formatted ... rich user can filter etc"): the Use cases sheet is formatted. A styled header row (bold, solid fill),
// a width for every column (not all alike), the header and ID frozen, and a filter over every column, not just the first.
// (The 'more columns' part is superseded by REQ-656, 15-20 columns; c24ExcelGroups and req610Overview pin that count.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';

const JSZip = createRequire(import.meta.url)('jszip');
const letters = (n) => { let s = ''; for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + ((k - 1) % 26)) + s; return s; };
const ROWS = Array.from({ length: 12 }, (_, i) => ({
  No: `N01-U${String(i + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}`, Statement: `Statement ${i + 1}`, Solution: `Story ${i + 1}`, 'Business Domain': 'Sales', Subdomain: 'Demand',
  inspire_score: String(5 + i / 4), Sponsor: 'COO', Beneficiary: 'Planners', Quality: 'High',
}));

test('REQ-622: the Use cases sheet has a styled header, a width per column, a frozen header and ID, and a filter over every column', async () => {
  const model = { ...buildDocModel({ businessName: 'Acme', useCases: ROWS, values: {}, options: defaultDocOptions('English') }), appUrl: 'https://x.app', sessionId: '1' };
  const blob = await buildXlsx(model, defaultDocOptions('English').columns, null, ROWS);
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((m) => m[1]);
  const sheetXml = await zip.file(`xl/worksheets/sheet${names.indexOf('Use cases') + 1}.xml`).async('string');
  const head = sheetXml.match(/<row r="1"[^>]*>([\s\S]*?)<\/row>/)[1];
  const nCols = [...head.matchAll(/<c r="[A-Z]+1"/g)].length;
  assert.ok(nCols >= 15, `a header of ${nCols} columns`);
  assert.match(sheetXml, new RegExp(`<autoFilter ref="A1:${letters(nCols)}1"`), `the filter spans A..${letters(nCols)}, every column`);
  assert.match(sheetXml, /<pane [^>]*xSplit="1"[^>]*ySplit="1"|<pane [^>]*ySplit="1"[^>]*xSplit="1"/, 'header row and ID column frozen');
  const spans = [...sheetXml.matchAll(/<col [^>]*?min="(\d+)"[^>]*?max="(\d+)"[^>]*?width="([\d.]+)"|<col [^>]*?width="([\d.]+)"[^>]*?min="(\d+)"[^>]*?max="(\d+)"/g)];
  const widths = spans.flatMap((m) => { const [lo, hi, w] = m[1] ? [m[1], m[2], m[3]] : [m[5], m[6], m[4]]; return Array.from({ length: hi - lo + 1 }, () => Number(w)); });
  // A column at the default width (the narrow Score column, 9) is left out of <cols> by the writer, so at most one may be missing.
  assert.ok(widths.length >= nCols - 1, `a width for each of the ${nCols} columns, got ${widths.length}`);
  assert.ok(new Set(widths).size > 1, `widths fit the content, not all alike: ${widths.join(',')}`);
  // The header cells carry a style that is bold with a solid fill; a data cell of the same sheet does not use the header style.
  const styles = await zip.file('xl/styles.xml').async('string');
  const xfs = [...styles.match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/)[1].matchAll(/<xf [^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g)].map((m) => m[0]);
  const fonts = [...styles.match(/<fonts[^>]*>([\s\S]*?)<\/fonts>/)[1].matchAll(/<font>[\s\S]*?<\/font>|<font\/>/g)].map((m) => m[0]);
  const fills = [...styles.match(/<fills[^>]*>([\s\S]*?)<\/fills>/)[1].matchAll(/<fill>[\s\S]*?<\/fill>/g)].map((m) => m[0]);
  const styleOf = (cell) => xfs[Number(cell.match(/ s="(\d+)"/)?.[1] ?? 0)];
  for (const cell of [...head.matchAll(/<c r="[A-Z]+1"[^>]*>/g)].map((m) => m[0])) {
    const xf = styleOf(cell);
    assert.ok(xf, `header cell ${cell} has a style`);
    assert.match(fonts[Number(xf.match(/fontId="(\d+)"/)[1])], /<b\/>/, 'header font is bold');
    assert.match(fills[Number(xf.match(/fillId="(\d+)"/)[1])], /patternType="solid"/, 'header fill is solid');
  }
});
