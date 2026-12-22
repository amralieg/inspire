import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

const rows = [
  { No: 'N01-U01', Name: 'Alpha', usecase: 'Alpha', 'Business Domain': 'Sales', Subdomain: 'S', 'Regulatory Notes': 'keep audit trail', review_meta: { owner: 'ops', rounds: 2 }, labels: ['a', 'b'] },
  { No: 'N01-U02', Name: 'Beta', usecase: 'Beta', 'Business Domain': 'Care', Subdomain: 'C', 'Regulatory Notes': 'none' },
];

const sheet = async (list) => {
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(list, {}, 'Acme', null, 'xlsx', { allColumns: true })).arrayBuffer()));
  const shared = [...(await zip.file('xl/sharedStrings.xml').async('string')).matchAll(/<si>(.*?)<\/si>/gs)].map((x) => [...x[1].matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join(''));
  return shared;
};

test('REQ-610 must-keep: the Excel carries every key of the use case, including those the UI does not show, once', async () => {
  const strings = await sheet(rows);
  for (const want of ['Regulatory Notes', 'keep audit trail', 'review_meta.owner', 'ops', 'review_meta.rounds', 'labels', 'a; b']) assert.ok(strings.includes(want), `workbook holds "${want}"`);
  assert.equal(strings.filter((s) => s === 'Regulatory Notes').length, 1, 'one column per extra key');
  assert.ok(!strings.includes('Business Domain'), 'a key that already has a column is not repeated');
});

test('REQ-610 must-fail: a use case with no extra keys adds no extra columns', async () => {
  const strings = await sheet([rows[1]].map(({ 'Regulatory Notes': _, ...r }) => r));
  assert.ok(!strings.includes('Regulatory Notes') && !strings.some((s) => /^review_meta/.test(s)));
});

test('REQ-610 must-keep: without the Overview option the workbook stays at the default columns (REQ-656)', async () => {
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(rows, {}, 'Acme')).arrayBuffer()));
  const shared = await zip.file('xl/sharedStrings.xml').async('string');
  assert.ok(!shared.includes('Regulatory Notes'));
});
