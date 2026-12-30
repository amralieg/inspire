// REQ-656 (Excel with 15-20 useful columns; supersedes REQ-610 E) and REQ-611 A (docgen says "Discovery effort saved").
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { buildUseCasesXlsx, buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { DEFAULT_EXCEL_COLUMNS, defaultDocOptions, EXCEL_COLUMNS } from '../src/lib/docgen/docOptions.js';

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
const USEFUL = ['ID', 'Use case', 'Domain', 'Subdomain', 'Score', 'Value (USD)', 'Statement', 'Tables'];
const withBobReason = (ucs, format = 'xlsx') => buildXlsx(buildDocModel({ businessName: '', useCases: ucs, values: {}, options: { languages: ['English'] } }), [...DEFAULT_EXCEL_COLUMNS, 'best_of_best_reason'], null, ucs, [], [], format);
const USELESS = ['Priority', 'Open', 'Quality', 'Tables (count)', 'Foundations', 'Priority alignment', 'Strategic alignment'];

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

test('REQ-656: the Strategy Docs Excel defaults to the same 15-20 columns; a person can still tick more', async () => {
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

// RC11K3-K12-01 (T-DOC-06): the catalog Excel has a column per strategy level and per row filter by default, a sane value cell, and a CSV with the same rows.
test('RC11K3-K12-01: strategy-level and row-filter columns by default, value through the shared formatter, CSV of the same rows', async () => {
  const ucs = [
    { No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', strategy_path: 'Grow > Retail; Cut cost > Ops', data_filters: [{ column: 'region', text: 'north' }] },
    { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Sales', strategy_path: 'Grow > Online', data_filters: [{ column: 'channel', text: 'web' }] },
  ];
  const values = { 'AI1-UC1': { amount: 1.3e21, currency: 'USD', status: 'estimated' }, 'AI1-UC2': { amount: 2500000, currency: 'USD', status: 'estimated' } };
  const blob = await buildUseCasesXlsx(ucs, values, '');
  const b = await book(blob);
  const h = await b.header('Use cases');
  for (const k of ['Strategy level 1', 'Strategy level 2', 'Filter: region', 'Filter: channel']) assert.ok(h.includes(k), `${k} column in ${h.join(' | ')}`);
  assert.ok(b.shared.includes('north') && b.shared.includes('Grow; Cut cost'), 'filter and level cells hold their text');
  const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
  assert.doesNotMatch(await zip.file('xl/worksheets/sheet2.xml').async('string'), /1\.3e\+?21|1300000000000000000000/i, 'the value cell is not a raw 1.3e21');
  const csv = await (await buildUseCasesXlsx(ucs, values, '', null, 'csv')).text();
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines.length, 3, 'header plus one row per use case');
  assert.ok(lines[0].startsWith('ID,Use case') && lines[0].includes('Filter: region'), 'same header as the sheet');
  assert.ok(lines[1].includes('First') && lines[2].includes('Second'), 'same rows in the same order');
});

// C38-C03br3-05 (T-DOC-06): the Excel and CSV carry the Best of Best reason the Review page shows; an old run without one gets an empty cell.
test('C38-C03br3-05: the best-of-best reason column equals the Review text, in Excel and CSV; empty for old rows', async () => {
  const ucs = [
    { No: 'AI1-UC1', Name: 'Starred', best_of_best: 'Y', best_of_best_rank: 1, best_of_best_reason: 'Highest value with ready data' },
    { No: 'AI1-UC2', Name: 'Not starred', best_of_best: 'N', best_of_best_reason: 'Lower value than the picks' },
    { No: 'AI1-UC3', Name: 'Old run row' },
  ];
  const b = await book(await withBobReason(ucs));
  const h = await b.header('Use cases');
  assert.ok(h.includes('Best of Best / below bar reason'), h.join(' | '));
  assert.ok(b.shared.includes('Highest value with ready data') && b.shared.includes('Lower value than the picks'));
  const csv = (await (await withBobReason(ucs, 'csv')).text()).trim().split(/\r?\n/);
  assert.ok(csv[1].includes('Highest value with ready data') && csv[2].includes('Lower value than the picks'));
  assert.equal(csv[3].split(',').length, csv[0].split(',').length, 'the old row still has every column');
});

// REQ-622: "poor Excel, not formatted ... rich user can filter etc": the Use cases sheet has a filter on every header cell, a frozen header row and ID column, and a styled (bold, filled) header.
test('REQ-622: the Use cases sheet has a filter over the header, a frozen header and ID column, and a styled header', async () => {
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(UCS, {}, '')).arrayBuffer()));
  const names = [...(await zip.file('xl/workbook.xml').async('string')).matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((x) => x[1]);
  const xml = await zip.file(`xl/worksheets/sheet${names.indexOf('Use cases') + 1}.xml`).async('string');
  assert.match(xml, /<autoFilter ref="A1:[A-Z]+1"/, 'a filter button on every header cell');
  assert.match(xml, /<pane [^>]*xSplit="1"[^>]*ySplit="1"[^>]*state="frozen"|<pane [^>]*state="frozen"[^>]*/, 'header row and ID column stay frozen');
  const styles = await zip.file('xl/styles.xml').async('string');
  assert.match(styles, /<b\/>/, 'a bold font is defined for the header');
  assert.match(styles, /<patternFill patternType="solid">/, 'a solid header fill is defined');
});
