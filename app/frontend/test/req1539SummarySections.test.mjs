import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';

const DOMAINS = ['Sales', 'Ops', 'Finance', 'People', 'Risk'];
const uc = (i) => ({ No: `N0${i % 5}-U${i}`, Name: `Case ${i} thing`, usecase: `Case ${i} thing`, 'Business Domain': DOMAINS[i % 5], Subdomain: 'S', Statement: `Case ${i} statement is long enough. More here.`, Solution: 'A model.',
  'Business Value': 'Value.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 7.9 - i / 10, Priority: 9 - i / 10, Value: 4, Feasibility: 4 - (i % 3), 'Tables Involved': 'cat.sch.t1' });
const useCases = Array.from({ length: 30 }, (_, i) => uc(i));
const values = Object.fromEntries(useCases.map((u, i) => [u.No, { amount: 100000 * (30 - i), currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const ARGS = { businessName: 'Acme', useCases, values, summary: ['Acme sells goods.'], foundations: [], language: 'English', date: '2026-12-05' };
const SECTIONS = { scope: /What go\/inspire did\./, domains: /Top domains: *Sales/, useCases: /Where to start\.[^A-Za-z]*Case 0/, value: /a year|\$[\d.,]+ ?[KMB]?/, nextSteps: /Next step\./ };
const missing = (text) => Object.entries(SECTIONS).filter(([, re]) => !re.test(text)).map(([k]) => k);
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('REQ-1539 the PPTX executive summary slide has scope, top domains, top use cases, value and next steps', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  let found = '';
  for (const n of Object.keys(zip.files).filter((f) => /slides\/slide\d+\.xml$/.test(f))) {
    const x = await zip.file(n).async('string');
    const t = [...x.matchAll(/<a:t>([^<]*)/g)].map((m) => m[1]).join(' ');
    if (/Executive Summary/.test(t) && /The opportunity\./.test(t)) found = t;
  }
  assert.ok(found, 'the executive summary slide exists');
  assert.deepEqual(missing(found), []);
});

test('REQ-1539 the PDF executive summary page has the same five sections', () => {
  const page = agentPdfPages(ARGS).find((p) => p.kind === 'exec');
  assert.deepEqual(missing(plain(page.svg)), []);
});
