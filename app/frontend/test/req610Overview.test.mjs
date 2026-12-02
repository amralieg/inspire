// REQ-656 (Excel with 15-20 useful columns; supersedes REQ-610 E) and REQ-611 A (docgen says "Discovery effort saved").
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { buildUseCasesXlsx, buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';

const UCS = [
  { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Sales', zz_extra: 'extra-two', nested: { a: { b: 'deep' } }, tags: ['t1', 't2'], rows: [{ k: 1 }] },
  { No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', zz_extra: 'extra-one' },
];

// REQ-656 (supersedes REQ-610 E and the 'more columns' part of REQ-622): "downloaded excel has too many useless columns, keep it simple, 15-20 col max".
// The header row of one sheet: its cells in order, shared strings resolved; the 4 sheets (EXP-XL-01) by name.
const book = async (blob) => {
  const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
  const shared = [...(await zip.file('xl/sharedStrings.xml').async('string')).matchAll(/<si>(.*?)<\/si>/gs)].map((x) => [...x[1].matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join('').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
  const header = async (n) => {
    const xml = await zip.file(`xl/worksheets/sheet${names.indexOf(n) + 1}.xml`).async('string');
    const row = xml.match(/<row r="1"[^>]*>(.*?)<\/row>/s)[1];
    return [...row.matchAll(/<c ([^>]*)>(?:<f>[^<]*<\/f>)?<v>([^<]*)<\/v><\/c>/g)].map((c) => (/\bt="s"/.test(c[1]) ? shared[Number(c[2])] : c[2]));
  };
  return { names, header, shared };
};
const USEFUL = ['ID', 'Use case', 'Domain', 'Subdomain', 'Score', 'Priority', 'Value (USD)', 'Statement', 'Tables'];
const USELESS = ['Open', 'Quality', 'Tables (count)', 'Foundations', 'Priority alignment', 'Strategic alignment'];

test('REQ-656: the Use cases tab Excel has 15-20 useful columns, no raw keys, and keeps the 4 sheets', async () => {
  const b = await book(await buildUseCasesXlsx(UCS, {}, ''));
  assert.deepEqual(b.names, ['Summary', 'Use cases', 'By domain', 'Data used'], 'EXP-XL-01: the 4 sheets stay');
  const h = await b.header('Use cases');
  assert.ok(h.length >= 15 && h.length <= 20, `15-20 columns, got ${h.length}: ${h.join(' | ')}`);
  for (const k of ['zz_extra', 'nested.a.b', 'No', 'Business Domain', 'tags', 'rows']) assert.ok(!h.includes(k), `raw key ${k} is not a column`);
  for (const k of USEFUL) assert.ok(h.includes(k), `useful column ${k} kept`);
  for (const k of USELESS) assert.ok(!h.includes(k), `useless column ${k} dropped`);
  assert.equal(h[0], 'ID', 'ID stays first (frozen with the header)');
  assert.ok(b.shared.indexOf('Second') < b.shared.indexOf('First'), 'rows follow the given order');
});

test('REQ-656: the Generate docs Excel defaults to the same 15-20 columns; a person can still tick more', async () => {
  const cols = defaultDocOptions().columns;
  assert.ok(cols.length >= 15 && cols.length <= 20, `default ticks 15-20 columns, got ${cols.length}`);
  const model = buildDocModel({ businessName: 'B', useCases: UCS, values: {}, options: { languages: ['English'] } });
  const h = await (await book(await buildXlsx(model, cols, null, UCS))).header('Use cases');
  assert.ok(h.length >= 15 && h.length <= 20, `15-20 columns by default, got ${h.length}: ${h.join(' | ')}`);
  for (const k of USELESS) assert.ok(!h.includes(k), `useless column ${k} not ticked by default`);
  const all = await (await book(await buildXlsx(model, EXCEL_COLUMNS.map((c) => c.id), null, UCS))).header('Use cases');
  assert.ok(all.includes('Foundations') && all.includes('Open'), 'a column the person ticks is still written');
});

test('REQ-611 A: the portfolio figure is called Discovery effort saved', () => {
  const m = buildAgentModel({ businessName: 'B', useCases: [UCS[1]], values: {}, summary: [] });
  assert.equal(m.value.consultant?.title, 'Discovery effort saved');
  assert.doesNotMatch(m.value.consultant.line, /consultant/i);
});
