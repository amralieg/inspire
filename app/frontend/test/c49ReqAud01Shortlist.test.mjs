// REQ-AUD-01 (D-C49-04): the generated docs lead with a value shortlist: at most 20 use cases, those with a calculated yearly value first
// (highest first), then the best ranked rest marked "not yet calculated"; the index and the cards still hold every use case.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const N = 30;
const id = (i) => `N01-U${String(i + 1).padStart(2, '0')}`;
const ucs = Array.from({ length: N }, (_, i) => ({ No: id(i), Name: `Case number ${i + 1}`, usecase: `Case number ${i + 1}`, 'Business Domain': 'Sales', Subdomain: 'Demand',
  'Inspire Score': 9 - i * 0.1, Quality: 'Very High', Statement: 'A statement.', Solution: 'A solution.' }));
// Use cases 16 to 29 are calculated in a shuffled amount; every third of the rest is estimated; the others have no value.
const mixed = Object.fromEntries(ucs.map((u, i) => [u.No, i >= 16 ? { amount: 1000 * ((i * 7) % 29 + 1), currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [] }
  : i % 3 === 0 ? { amount: 9e9, currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] } : null]).filter(([, v]) => v));
const args = (values) => ({ businessName: 'Acme', useCases: ucs, values, summary: ['A.', 'B.'], foundations: [], language: 'English', date: '2026-12-08' });

test('mixed statuses: at most 20, calculated first by value, the fills labelled, all 30 still in the model', () => {
  const m = buildAgentModel(args(mixed));
  assert.equal(m.shortlist.length, 20);
  const calc = m.shortlist.filter((v) => v.calculated);
  assert.equal(calc.length, 20 - m.shortlist.filter((v) => !v.calculated).length);
  assert.ok(m.shortlist.slice(0, calc.length).every((v) => v.calculated), 'calculated ones first');
  const amounts = calc.map((v) => v.value.amount);
  assert.deepEqual(amounts, [...amounts].sort((a, b) => b - a), 'highest calculated value first');
  assert.ok(m.shortlist.every((v) => v.value?.status !== 'estimated' || !v.calculated), 'an estimate never counts as calculated');
  assert.equal(m.ranked.length, N);
  assert.equal(new Set(m.ranked.map((v) => v.id)).size, N);
});

test('fewer than 20 calculated: the fill is the best ranked rest, each labelled not yet calculated', () => {
  const few = Object.fromEntries(Object.entries(mixed).filter(([, v]) => v.status === 'calculated').slice(0, 5));
  const m = buildAgentModel(args(few));
  const calc = m.shortlist.filter((v) => v.calculated);
  assert.equal(m.shortlist.length, 20);
  assert.ok(calc.length > 0 && calc.length < 20);
  const fills = m.shortlist.slice(calc.length);
  assert.ok(fills.every((v) => !v.calculated && v.title.includes('not yet calculated')));
  const ranks = fills.map((v) => v.rank);
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), 'fills follow the rank');
});

test('no calculated value: 20 fills, all labelled; 20 or fewer use cases: no shortlist', () => {
  const m = buildAgentModel(args({}));
  assert.equal(m.shortlist.length, 20);
  assert.ok(m.shortlist.every((v) => !v.calculated && v.title.includes('not yet calculated')));
  assert.equal(buildAgentModel({ ...args(mixed), useCases: ucs.slice(0, 20) }).shortlist.length, 0);
});

test('the PDF and the PPTX lead with the shortlist, and the index still has all 30', async () => {
  const pages = agentPdfPages(args(mixed));
  const kinds = pages.map((p) => p.kind).filter((k, i, a) => k !== a[i - 1]);
  assert.deepEqual(kinds.slice(0, 3), ['cover', 'contents', 'shortlist']);
  const first = pages[2].svg;
  assert.ok(first.includes('Top 20 of 30'), 'the section states the count');
  const idx = pages.filter((p) => p.kind === 'index').map((p) => p.svg).join('');
  for (let i = 0; i < N; i += 1) assert.ok(idx.includes(`Case number ${i + 1}<`) || idx.includes(`Case number ${i + 1} `), `case ${i + 1} is in the index`);
  const zip = await JSZip.loadAsync(await buildAgentPptx(args(mixed)));
  const names = [];
  for (const f of Object.keys(zip.files).filter((x) => /^ppt\/slides\/slide\d+\.xml$/.test(x)).sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10))) {
    names.push(/name="slide:([a-z_]+)/.exec(await zip.file(f).async('string'))?.[1]);
  }
  assert.deepEqual(names.slice(0, 3), ['cover', 'contents', 'shortlist']);
});
