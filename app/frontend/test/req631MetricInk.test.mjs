// REQ-631 (owner, verbatim "Red (value), Green (Discovery cost), Blue (score)"): the At stake figure and the build line's value amount wear value red, and the
// PPTX discovery-cost line wears a green that reads on the slide ground. Fail-first on dev: At stake was the warning amber, the build amount neutral,
// and the deck line the light fill green (about 2:1 on white).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { buildAgentPptx, agentPptxSlides } from '../src/lib/docgen/agentPptx.js';
import { contrast } from '../src/lib/docgen/designs/core.js';
import { DOC_COLORS } from '../src/lib/docgen/agentModel.js';
import { METRIC_HEX, SAVED_INK } from '../src/lib/metricStyle.js';
import { ARGS } from './c27x_fixture.mjs';
import fs from 'node:fs';
import ExcelJS from 'exceljs';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildPptx } from '../src/lib/docgen/pptxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, DEFAULT_EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { DESIGNS } from '../src/lib/docgen/designs/model.js';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r631-'));
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBadge } from './src/components/ValueBadge.jsx'; export { RunValue } from './src/components/BuildNext.jsx';", resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' },
});
const b = createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
const classOf = (h, attr) => (h.match(new RegExp(`${attr}[^>]*class="([^"]*)"|class="([^"]*)"[^>]*${attr}`)) || []).slice(1).find(Boolean) || '';

test('REQ-631: the value badge shows At stake in value red and Saved in discovery-cost green', () => {
  const h = html(b.ValueBadge, { atStake: [{ kind: 'money', unit: 'USD', amount: 2400 }], saved: [{ kind: 'money', unit: 'USD', amount: 900 }] });
  assert.match(classOf(h, 'data-value-headline="at stake"'), /\btext-db-red-fg\b/);
  assert.doesNotMatch(classOf(h, 'data-value-headline="at stake"'), /warning/);
  assert.match(classOf(h, 'data-value-headline="saved"'), /\btext-success-fg\b/); // must-keep
});

test('REQ-631: the build line amount is value red', () => {
  const row = { id: 'u1', value: { status: 'calculated', verb: 'Value at stake', currency: 'USD', amount: 2400 } };
  const h = html(b.RunValue, { row });
  assert.match(classOf(h, 'data-value-line-amount'), /\btext-db-red-fg\b/);
});

test('REQ-631: the deck discovery-cost line is green ink that reads on the slide ground; value text stays red', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const outline = agentPptxSlides(ARGS); const at = outline.findIndex((s) => s.kind === 'value');
  const xml = await zip.file(`ppt/slides/slide${at + 1}.xml`).async('string');
  const sp = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).find((x) => /Discovery effort saved/.test(x));
  assert.ok(sp, 'the discovery-cost line is on the value slide');
  const col = `#${sp.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/)[1]}`;
  assert.equal(col.toUpperCase(), SAVED_INK.toUpperCase());
  assert.ok(contrast(col, `#${DOC_COLORS.page}`) >= 4.5, `${col} on the slide ground`);
  const money = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).filter((x) => /<a:t>\$[\d.,]+[KMB]?<\/a:t>/.test(x));
  for (const m of money) assert.equal(m.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/)[1].toUpperCase(), METRIC_HEX.value.slice(1).toUpperCase()); // must-keep
});

// The saved colour (#22C55E, about 2:1 on white) is a fill; every export that draws the discovery-cost figure as text uses the readable shade.
const SAVED_FILL = METRIC_HEX.saved.slice(1).toUpperCase();
const UCS = [{ No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', 'Inspire Score': 8.6 }, { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Sales', 'Inspire Score': 6.1 }];
const CONSULTANT = { title: 'Discovery effort saved', hours: 40, amount: 9000, currency: 'USD', text: '$9.0K', line: 'x', rate: 'y' };
const docWithSaved = () => { const d = buildDocModel({ businessName: 'B', useCases: UCS, values: {}, options: { ...defaultDocOptions('English'), languages: ['English'] } }); d.consultant = CONSULTANT; return d; };

test('REQ-631: the Excel Summary discovery-cost figure is the readable saved green, not the fill green', async () => {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await (await buildXlsx(docWithSaved(), DEFAULT_EXCEL_COLUMNS, null, UCS)).arrayBuffer());
  const argb = wb.getWorksheet('Summary').getCell('B10').font?.color?.argb;
  assert.equal(argb, `FF${SAVED_INK.slice(1)}`);
  assert.ok(contrast(`#${argb.slice(2)}`, '#FFFFFF') >= 4.5);
});

for (const id of Object.keys(DESIGNS)) {
  test(`REQ-631: the ${id} deck cover shows the discovery cost in a readable green, never the fill green`, async () => {
    const theme = { ...resolveTheme('executive', 'databricks', '', 'light'), design: id, tokens: DESIGNS[id].themes.light, fonts: DESIGNS[id].fonts };
    const zip = await JSZip.loadAsync(await buildPptx(docWithSaved(), theme));
    const xml = await zip.file('ppt/slides/slide1.xml').async('string');
    const sp = (xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []).find((x) => /<a:t>\$9(\.0)?K<\/a:t>/.test(x));
    assert.ok(sp, 'the discovery-cost figure is on the cover');
    const col = sp.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/)[1].toUpperCase();
    assert.notEqual(col, SAVED_FILL);
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(col.slice(i, i + 2), 16));
    assert.ok(g > r && g > bl, `${col} is a green`);
  });
}

test('REQ-631: no export source draws the fill green as text (METRIC_HEX.saved is for fills; text uses METRIC_TEXT or SAVED_INK)', () => {
  const dir = new URL('../src/lib/docgen/', import.meta.url);
  const files = ['xlsxDoc.js', 'agentPdf.js', 'agentPptx.js', 'designs/pptxDesign.js'];
  for (const f of files) {
    const src = fs.readFileSync(new URL(f, dir), 'utf8');
    assert.ok(!/color:\s*[^,}]*METRIC_HEX\.saved|tone\('saved'\)|color:\$\{METRIC_HEX\[|color: (mt|metric) \? METRIC_HEX\[/.test(src), `${f} uses the fill green or METRIC_HEX[...] as text`);
  }
});
