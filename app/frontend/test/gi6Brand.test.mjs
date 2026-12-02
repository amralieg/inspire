// GI-6a (REQ-628, REQ-631): the product is go/inspire in every export, notebook, installer and index string (JSX is GI-6b), and the exports colour
// score blue, value red and discovery cost saved green from METRIC_HEX.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { METRIC_HEX } from '../src/lib/metricStyle.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '..', 'src');
const app = path.join(here, '..', '..');
const OLD = /Databricks Inspire AI|Inspire AI|Databricks Inspire/;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l]);
// The installer keeps "Inspire AI" as the marker that finds Apps installed before the rename; it is not shown.
const MARKER = /INSPIRE_APP_MARKS/;

test('GI-6a: no old product name in docgen, docLabels, index.html, the installer or the notebook markdown cells', () => {
  const files = [...walk(path.join(src, 'lib', 'docgen')), path.join(here, '..', 'index.html'), path.join(app, 'installer', 'inspire_setup.py')];
  const hits = files.flatMap(lines).filter(([, , l]) => OLD.test(l) && !MARKER.test(l)).map(([f, n, l]) => `${path.relative(app, f)}:${n} ${l.trim().slice(0, 90)}`);
  const cells = ['dbx_inspire_ai_agent.ipynb', path.join('agent', 'agent', 'dbx_inspire_ai_agent.ipynb')].flatMap((nb) => {
    const j = JSON.parse(fs.readFileSync(path.join(app, nb), 'utf8'));
    return j.cells.filter((c) => c.cell_type === 'markdown').map((c, i) => [nb, i, c.source.join('')]).filter(([, , s]) => OLD.test(s)).map(([nb2, i]) => `${nb2} markdown cell ${i}`);
  });
  assert.deepEqual([...hits, ...cells], []);
  assert.ok(!/Powered by Databricks AI/.test(fs.readFileSync(path.join(src, 'lib/docgen/agentModel.js'), 'utf8').split('\n').filter((l) => /pdf_title|pptx_main_title/.test(l)).join('')), 'the legacy title');
});

test('GI-6a: PDF, PPTX and infographic take score, value and saved colours from METRIC_HEX', () => {
  const styles = path.join(src, 'lib/docgen/designs/styles');
  const sites = [...fs.readdirSync(styles).map((f) => path.join(styles, f)), path.join(src, 'lib/docgen/designs/pptxDesign.js'), path.join(src, 'lib/docgen/designs/scoreInfographic.js')];
  for (const f of ['agentPdf.js', 'agentPptx.js'].map((n) => path.join(src, 'lib/docgen', n))) assert.ok(/METRIC_HEX\.saved/.test(fs.readFileSync(f, 'utf8')), `${path.basename(f)} colours the discovery cost saved`);
  for (const f of sites) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of /scoreInfographic/.test(f) ? ['score'] : ['score', 'value']) assert.ok(new RegExp(`METRIC_HEX\\.${m}`).test(s), `${path.relative(src, f)} uses METRIC_HEX.${m}`);
  }
});

test('GI-6a: the Excel Summary totals the discovery cost saved in green, score blue and value red', async () => {
  const model = buildDocModel({ businessName: 'Acme', useCases: [{ id: 'AI1-UC1', name: 'Predict churn', domain: 'Sales', score: 8.2 }], values: {}, options: { languages: ['English'] } });
  const blob = await buildXlsx({ ...model, nova: { bytes: null } }, ['name']);
  const JSZip = createRequire(import.meta.url)('jszip');
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const strings = await zip.file('xl/sharedStrings.xml').async('string');
  const sheet = await zip.file('xl/worksheets/sheet1.xml').async('string');
  const styles = await zip.file('xl/styles.xml').async('string');
  assert.ok(strings.includes('Discovery cost saved'), 'the Summary labels it');
  const argb = (m) => `FF${METRIC_HEX[m].replace('#', '')}`;
  assert.equal(argb('saved'), 'FF22C55E');
  for (const m of ['score', 'value', 'saved']) assert.ok(styles.includes(argb(m)), `${m} colour in the workbook styles`);
  assert.ok(/<c r="B10"/.test(sheet), 'the saved total sits under the totals');
});
