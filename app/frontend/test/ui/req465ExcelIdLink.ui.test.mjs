// REQ-465: the ID column in the Excel links to the use case itself in the App (must-keep: linked with the encoded id; must-fail: plain id text, a link to another row or another run).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { defaultDocOptions } from '../../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { buildXlsx } from '../../src/lib/docgen/xlsxDoc.js';

const JSZip = createRequire(import.meta.url)('jszip');
const UCS = [
  { No: 'N01-U01', Name: 'Predict delay risk', Statement: 's', Solution: 'x', Subdomain: 'Ops', inspire_score: '9.1', domain: 'Ops' },
  { No: 'N02-U01', Name: 'Win back members', Statement: 's2', Solution: 'x', Subdomain: 'CRM', inspire_score: '8.0', domain: 'CRM' },
];
const model = (appUrl) => ({ ...buildDocModel({ businessName: 'A', useCases: UCS, values: {}, options: defaultDocOptions('English') }), appUrl, sessionId: '42' });
const useCasesXml = async (m) => {
  const blob = await buildXlsx(m, ['id', 'name']);
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  return zip.file('xl/worksheets/sheet2.xml').async('string');
};
const idCells = (xml) => [...xml.matchAll(/<c r="(A\d+)"[^>]*>\s*<f>([^<]*)<\/f>/g)].map((m) => [m[1], m[2].replace(/&quot;/g, '"')]);

// The guard: two ID cells, each a HYPERLINK to its own use case in this run, link text the id.
// buildDocModel renumbers N01-U01 and N02-U01 to AI01-UC01 and AI02-UC01, so the ids are written out here.
function assertIdLinks(cells) {
  assert.equal(cells.length, 2);
  for (const [i, [ref, f]] of cells.entries()) {
    const id = `AI0${i + 1}-UC01`;
    assert.equal(ref, `A${i + 2}`);
    assert.equal(f, `HYPERLINK("https://app.example.com/#/review/42/${id}","${id}")`);
  }
}

test('REQ-465 must-keep: each ID cell is a HYPERLINK to that use case in the App, link text is the id', async () => {
  assertIdLinks(idCells(await useCasesXml(model('https://app.example.com'))));
});

test('REQ-465 must-keep: without an App address no link is written', async () => {
  const xml = await useCasesXml(model(''));
  assert.deepEqual(idCells(xml), []);
  assert.doesNotMatch(xml, /HYPERLINK/);
});

test('REQ-465 must-fail: an exporter whose ID column is plain text fails the link guard', async () => {
  const file = new URL('../../src/lib/docgen/xlsxDoc.js', import.meta.url);
  const real = readFileSync(file, 'utf8');
  const planted = real
    .replace("from 'jszip'", `from '${pathToFileURL(createRequire(import.meta.url).resolve('jszip')).href}'`)
    .replace("import('exceljs')", `import('${pathToFileURL(createRequire(import.meta.url).resolve('exceljs')).href}')`)
    .replace(/from '(\.[^']+)'/g, (_, rel) => `from '${new URL(rel, file).href}'`)
    .replace('id: (u, m) => link(caseLink(m.appUrl, m.sessionId, u.id), u.id),', 'id: (u) => ({ value: String(u.id) }),');
  assert.notEqual(planted, real, 'the mutant was planted');
  const mutant = await import(`data:text/javascript,${encodeURIComponent(planted)}`);
  const blob = await mutant.buildXlsx(model('https://app.example.com'), ['id', 'name']);
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const cells = idCells(await zip.file('xl/worksheets/sheet2.xml').async('string'));
  assert.throws(() => assertIdLinks(cells), 'a plain-text ID column is caught');
});
