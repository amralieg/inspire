// REQ-AUD-01c: when some use cases have no calculated value, the shortlist section of the docs leads with "K of N use cases not yet calculated"; with none missing there is no such line.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const N = 30;
const ucs = Array.from({ length: N }, (_, i) => ({ No: `N01-U${String(i + 1).padStart(2, '0')}`, Name: `Case number ${i + 1}`, usecase: `Case number ${i + 1}`, 'Business Domain': 'Sales', Subdomain: 'Demand',
  'Inspire Score': 9 - i * 0.1, Quality: 'Very High', Statement: 'A statement.', Solution: 'A solution.' }));
const calc = (n) => Object.fromEntries(ucs.slice(0, n).map((u, i) => [u.No, { amount: 1000 * (i + 1), currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [] }]));
const args = (values) => ({ businessName: 'Acme', useCases: ucs, values, summary: ['A.', 'B.'], foundations: [], language: 'English', date: '2026-12-08' });

test('K of N not yet calculated leads the shortlist note', () => {
  const m = buildAgentModel(args(calc(22)));
  assert.ok(m.shortlistNote.startsWith('8 of 30 use cases not yet calculated'), m.shortlistNote);
  assert.ok(m.shortlistNote.includes('The index lists all 30'));
});

test('every use case calculated: no warning line', () => {
  assert.ok(!buildAgentModel(args(calc(30))).shortlistNote.includes('not yet calculated'));
});

test('the deck shows the warning line on its shortlist slide', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args(calc(22))));
  const xml = (await Promise.all(Object.keys(zip.files).filter((f) => /ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')))).join('');
  assert.ok(xml.includes('8 of 30 use cases not yet calculated'));
});
