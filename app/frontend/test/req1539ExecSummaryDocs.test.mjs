import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { agentPptxSlides } from '../src/lib/docgen/agentPptx.js';

const uc = (no, name, domain, score) => ({
  No: no, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'Demand', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: 'Teams cannot see this early enough, so every plan is late. A second sentence adds more.', Solution: 'A model scores it each day.',
  'Business Value': 'Planners act sooner.', Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer', 'Tables Involved': 'main.s.orders, main.s.customers',
  Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': score, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
});
const useCases = [uc('N01-U01', 'Forecast weekly demand', 'Sales Planning', 9), uc('N01-U02', 'Price elasticity by store', 'Sales Planning', 8.5), uc('N02-U01', 'Spot late suppliers', 'Supply Chain', 8)];
const values = Object.fromEntries(useCases.map((u, i) => [u.No, { amount: 1000000 + i * 90000, currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const ARGS = { businessName: 'Acme', useCases, values, summary: ['Acme runs stores where margins move daily.', 'Forecasting and pricing are the first moves.'], foundations: [], language: 'English', date: '2026-12-06' };
const SECTIONS = { scope: 'What go/inspire did', domains: 'Top domains', useCases: 'Where to start', value: /USD|\$|million|M\b/, nextSteps: 'Next step' };
const plain = (s) => s.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const check = (text, where) => {
  for (const [k, want] of Object.entries(SECTIONS)) assert.ok(want instanceof RegExp ? want.test(text) : text.includes(want), `${where}: the executive summary lacks ${k}`);
  assert.ok(text.includes('Sales Planning'), `${where}: the top domain is named`);
  assert.ok(text.includes('Forecast weekly demand'), `${where}: the top use case is named`);
};

test('REQ-1539 the PDF executive summary page has scope, top domains, top use cases, value and next steps', () => {
  const exec = agentPdfPages(ARGS).filter((p) => p.kind === 'exec');
  assert.equal(exec.length, 1);
  check(plain(exec[0].svg), 'PDF');
});

test('REQ-1539 must-fail: a value-only summary page is caught by the same check', () => {
  assert.throws(() => check('The opportunity. Acme could save USD 3M a year. Sales Planning Forecast weekly demand', 'value-only'), /lacks scope/);
});

test('REQ-1539 the PPTX deck opens with the summary and carries scope, top domains, top use cases, value and next steps slides', () => {
  const kinds = agentPptxSlides(ARGS).map((x) => x.kind);
  for (const k of ['summary', 'purpose', 'portfolio', 'top_index', 'value', 'roadmap']) assert.ok(kinds.includes(k), `PPTX lacks the ${k} slide`);
  assert.ok(kinds.indexOf('summary') < kinds.indexOf('portfolio') && kinds.indexOf('portfolio') < kinds.indexOf('value') && kinds.indexOf('value') < kinds.indexOf('roadmap'));
});
