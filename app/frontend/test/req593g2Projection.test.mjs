// REQ-593g-2: a valued use case shows its 3-year projection on the one-page-per-use-case PDF page and on its PPTX slide (chart; the table is in the notes).
// Fixture is that of c34Req593fPptx.test.mjs. The must-fail case is a temp copy of the real deck with the chart parts stripped.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import disclaimer from '../../backend/lib/valueDisclaimer.json' with { type: 'json' };

import { moneyText } from '../src/lib/valueWizard.js';
import { displayId } from '../../shared/useCaseId.mjs';
// The same 2-domain fixture as c25AgentPdf.test.mjs.
const full = (id, domain, sub, name, extra = {}) => ({
  No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: sub, type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${name.toLowerCase()} early enough. A second sentence explains more.`,
  Solution: `A model scores ${name.toLowerCase()} every day from the order history.`,
  'Business Value': `Planners act a week sooner on ${name.toLowerCase()}.`,
  Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer', 'Business Priority Alignment': 'Increase Revenue',
  'Strategic Goals Alignment': 'Reduce Cost, Increase Revenue', 'Tables Involved': 'main.s.orders, main.s.customers',
  Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.7, elite_score: 8.1, bob_score: 8.4, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
  data_filters: [{ column: 'region', text: 'north' }], use_case_kind: 'forecast', kind_label: 'Forecast', kind_family_label: 'Predict',
  key_measure_note: 'Units sold per day', serving_summary: 'A daily forecast per product', method_summary: 'Exponential smoothing per series',
  value_source: 'Less waste', value_estimate_text: 'About 2% less waste',
  KPIs: [{ name: 'Waste rate', direction: 'decrease', unit: '%' }], 'Expected Key Results': [{ statement: 'Waste down 2 points in a quarter' }],
  'Measures of Success': ['Forecast error under 15%'], 'Financial Benefits': ['Lower write-offs'], 'Non-Financial Benefits': ['Calmer mornings'],
  Foundations: ['F1'], notebook_path: `/Workspace/out/${id}.ipynb`, ...extra,
});
const UCS = [
  full('N01-U01', 'Sales', 'Demand', 'Forecast product demand', { elite_status: 'ELITE', best_of_best: 'Y', best_of_best_rank: 1, best_of_best_score: 9.1 }),
  full('N01-U02', 'Sales', 'Pricing', 'Price elasticity by store', { 'Inspire Score': 7.9 }),
  full('N02-U01', 'Operations', 'Stock', 'Spot late suppliers', { 'Inspire Score': 8.2 }),
  full('N02-U02', 'Operations', 'Stock', 'Cover a quiet domain', { 'Inspire Score': 5.1, elite_status: 'DOMAIN_COVERAGE_PICK', coverage_pick_reason: 'no use case above the bar' }),
];
const Y = (n) => [1, 2, 3].map((k) => ({ year: k, low: n * k * 0.6, likely: n * k, high: n * k * 1.4 })); // REQ-593g: the three-year projection
const VALUES = {
  'N01-U01': { amount: 1200000, yearly: Y(1200000), currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [{ name: 'Waste', share: 0.7 }, { name: 'Labour', share: 0.3 }] },
  'N01-U02': { amount: 300000, yearly: Y(300000), currency: 'USD', status: 'estimated', verb: 'GROW REVENUE', story: '', factors: [] },
  'N02-U01': { amount: 450000, yearly: Y(450000), currency: 'USD', status: 'estimated', verb: 'AVOID RISK', story: '', factors: [] },
};
const FOUNDATIONS = [{ id: 'F1', name: 'Orders and customers', tables: ['main.s.orders', 'main.s.customers'], use_case_count: 3,
  joins: [{ left: 'main.s.orders.customer_id', right: 'main.s.customers.id' }], use_cases: ['N01-U01', 'N01-U02', 'N02-U01'] }];
const SUMMARY = ['Acme runs stores where margins move daily.', 'Forecasting and pricing are the first moves.'];
const ARGS = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: SUMMARY, foundations: FOUNDATIONS, language: 'English', date: '2026-11-26' };


const slideXmls = async (bytes) => {
  const zip = await JSZip.loadAsync(bytes);
  const out = [];
  for (const f of Object.keys(zip.files).filter((x) => /^ppt\/slides\/slide\d+\.xml$/.test(x))) {
    const xml = await zip.file(f).async('string');
    const rels = await zip.file(f.replace('slides/', 'slides/_rels/') + '.rels').async('string');
    out.push({ xml, rels });
  }
  return out;
};
// The use case slides of valued use cases that carry a chart and the "Value by year" bar labels.
const withChart = async (bytes) => (await slideXmls(bytes)).filter((s) => /name="slide:uc_(info|card):/.test(s.xml) && /charts\/chart\d+\.xml/.test(s.rels) && /name="bar-label:/.test(s.xml)).length;
const stripCharts = async (bytes) => {
  const zip = await JSZip.loadAsync(bytes);
  for (const f of Object.keys(zip.files).filter((x) => /^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(x))) {
    zip.file(f, (await zip.file(f).async('string')).replace(/charts\/chart\d+\.xml/g, 'x.xml'));
  }
  return zip.generateAsync({ type: 'uint8array' });
};

test('(a) PPTX: every valued use case slide has the projection chart', async () => {
  assert.equal(await withChart(await buildAgentPptx(ARGS)), 3, 'three valued use cases, three charted slides');
});
test('(a-must-fail) a deck copy with the chart parts stripped is caught by the same check', async () => {
  assert.equal(await withChart(await stripCharts(await buildAgentPptx(ARGS))), 0);
});
test('(b) PDF: a valued use case page carries the Year 1-3 projection with Low, Likely, High', () => {
  const pages = agentPdfPages(ARGS).filter((p) => p.kind === 'cards').map((p) => p.svg + (p.html || '')).join('\n');
  for (const w of ['Year 1', 'Year 2', 'Year 3', 'Low', 'Likely', 'High']) assert.ok(pages.includes(w), `the card pages have ${w}`);
});
test('(b-must-keep) an unvalued use case has no projection of its own', async () => {
  const args = { ...ARGS, values: {} };
  assert.equal(await withChart(await buildAgentPptx(args)), 0);
});
