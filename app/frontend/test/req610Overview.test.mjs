// REQ-610 E (Excel with every column) and REQ-611 A (docgen says "Discovery effort saved").
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';

const UCS = [
  { No: 'AI1-UC2', Name: 'Second', 'Business Domain': 'Sales', zz_extra: 'extra-two', nested: { a: { b: 'deep' } }, tags: ['t1', 't2'], rows: [{ k: 1 }] },
  { No: 'AI1-UC1', Name: 'First', 'Business Domain': 'Ops', zz_extra: 'extra-one' },
];
const strings = async (blob) => {
  const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
  return [...(await zip.file('xl/sharedStrings.xml').async('string')).matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((x) => x[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
};

test('REQ-610 E: a key present in no column list is a column; nested keys use dots; arrays join; rows follow the given order', async () => {
  const s = await strings(await buildUseCasesXlsx(UCS, {}, ''));
  assert.ok(s.includes('zz_extra'), 'zz_extra header');
  assert.ok(s.includes('nested.a.b') && s.includes('deep'), 'nested key flattened with dots');
  assert.ok(s.some((x) => x.includes('t1') && x.includes('t2') && /t1\s+t2/.test(x)), 'scalar array joined by newline');
  assert.ok(s.some((x) => x.includes('{"k":1}')), 'array of objects as JSON');
  assert.ok(s.indexOf('extra-two') < s.indexOf('extra-one'), 'row order = given order');
  assert.ok(s.indexOf('ID') < s.indexOf('Use case') && s.indexOf('Use case') < s.indexOf('zz_extra'), 'existing columns first, extras after');
});

test('REQ-611 A: the portfolio figure is called Discovery effort saved', () => {
  const m = buildAgentModel({ businessName: 'B', useCases: [UCS[1]], values: {}, summary: [] });
  assert.equal(m.value.consultant?.title, 'Discovery effort saved');
  assert.doesNotMatch(m.value.consultant.line, /consultant/i);
});
