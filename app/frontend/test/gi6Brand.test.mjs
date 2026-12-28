// GI-6a (REQ-628, REQ-631): the product is go/inspire in every export, notebook, installer and index string (JSX is GI-6b), and the exports colour
// score blue, value red and discovery cost saved green from METRIC_HEX.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildXlsx, buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { METRIC_HEX } from '../src/lib/metricStyle.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '..', 'src');
const app = path.join(here, '..', '..');
const OLD = /Databricks Inspire AI|Inspire AI|Databricks go\/inspire/;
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
  for (const f of sites) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of ['score', 'value', 'saved']) assert.ok(new RegExp(`METRIC_HEX\\.${m}|metricInk\\('${m}'`).test(s), `${path.relative(src, f)} uses METRIC_HEX.${m} or metricInk('${m}') (REQ-631)`);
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
  assert.deepEqual([argb('value'), argb('saved'), argb('score')], ['FFC62A14', 'FF22C55E', 'FF1D4ED8'], 'REQ-631: Red value, Green discovery cost, Blue score');
  for (const m of ['score', 'value', 'saved']) assert.ok(styles.includes(argb(m)), `${m} colour in the workbook styles`);
  assert.ok(/<c r="B10"/.test(sheet), 'the saved total sits under the totals');
});

// c29 brand (REQ-628, REQ-631, REQ-633): GI-6b the visible JSX and message text says go/inspire, the Review header and row score wear the score box, and a finished run says Finished.
test('GI-6b: no visible "Inspire AI" in any page or component or the permission request text', () => {
  const files = [...walk(path.join(src, 'pages')), ...walk(path.join(src, 'components')), path.join(src, 'lib', 'ucPermissionErrors.js')];
  const hits = files.flatMap(lines).filter(([, , l]) => /Inspire AI/.test(l)).map(([f, n, l]) => `${path.relative(src, f)}:${n} ${l.trim().slice(0, 80)}`);
  assert.deepEqual(hits, []);
});

test('GI-6b: the Review header Avg score and every score box use the metric style; a finished run chip says Finished', () => {
  const read = (f) => fs.readFileSync(path.join(src, f), 'utf8');
  assert.ok(/StatBox/.test(read('components/results/RunHeader.jsx')), 'RunHeader draws its metric stats with StatBox');
  assert.ok(/'score'\]/.test(read('pages/ResultsPage.jsx').split('\n').find((l) => /stats=.*Avg go\/inspire score/.test(l))), 'the header stat names its metric');
  const badge = read('components/InspireScoreBadge.jsx');
  assert.ok(!/border-border-strong bg-surface/.test(badge) && /metricStyle\('score'\)/.test(badge) && /Gauge/.test(badge), 'the score box is blue with the gauge icon');
  assert.ok(/finished:\s*\{ label: 'Finished'/.test(read('pages/ChoosePage.jsx')), 'the finished chip');
});

test('REQ-623: the one-click workbook links every use-case ID to its App page', async () => {
  const JSZip = createRequire(import.meta.url)('jszip');
  const sheets = async (...extra) => {
    const zip = await JSZip.loadAsync(Buffer.from(await (await buildUseCasesXlsx([{ id: 'AI1-U1', name: 'Price check', score: 7 }], {}, 'Acme', null, 'xlsx', ...extra)).arrayBuffer()));
    const names = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f));
    return (await Promise.all(names.map((f) => zip.file(f).async('string')))).join('\n') + (await zip.file('xl/sharedStrings.xml').async('string'));
  };
  assert.match(await sheets({ appUrl: 'https://x.example/app', sessionId: 's1' }), /HYPERLINK\("https:\/\/x\.example\/app\/#\/review\/s1\/AI1-U1"/);
  const plain = await sheets();
  assert.ok(plain.includes('AI1-U1') && !/HYPERLINK\([^)]*\/#\/review\//.test(plain), 'no broken link without an App address');
});

// REQ-465 (Amr: "the ID column in the excel needs to link to the inspire use case itself"): the ID cell itself is the link, with only the ID column picked.
test('REQ-465: the ID column cell is a HYPERLINK to the use case page, plain text without an App address', async () => {
  const JSZip = createRequire(import.meta.url)('jszip');
  const sheet = async (model) => {
    const zip = await JSZip.loadAsync(Buffer.from(await (await buildXlsx({ nova: null, language: 'en', ...model, useCases: [{ id: 'AI1-U1', name: 'Price check', score: 7 }] }, ['id'], null, null, [], [], 'xlsx')).arrayBuffer()));
    const names = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f));
    return (await Promise.all(names.map((f) => zip.file(f).async('string')))).join('\n');
  };
  assert.match(await sheet({ appUrl: 'https://x.example/app', sessionId: 's1' }), /HYPERLINK\("https:\/\/x\.example\/app\/#\/review\/s1\/AI1-U1","AI1-U1"\)/);
  assert.doesNotMatch(await sheet({}), /HYPERLINK/);
});

test('REQ-624: the Excel Summary carries the go/inspire name', async () => {
  const model = buildDocModel({ businessName: 'Acme', useCases: [{ id: 'AI1-UC1', name: 'Predict churn', domain: 'Sales', score: 8.2 }], values: {}, options: { languages: ['English'] } });
  const blob = await buildXlsx({ ...model, nova: { bytes: null } }, ['name']);
  const JSZip = createRequire(import.meta.url)('jszip');
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const strings = await zip.file('xl/sharedStrings.xml').async('string');
  assert.ok(strings.includes('>go/inspire<'), 'the Summary title is the go/inspire name');
});
