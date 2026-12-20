// c124h2 (REQ-593c, REQ-593f). 593c: the info graph page (Problem/Opportunity, Solution, Benefits, Value, each a graphic) is in the PDF by default.
// 593f: the PDF ends with the short business-value disclaimer (dollar values are estimates, not promises).
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages, pageTextLines } from '../src/lib/docgen/agentPdf.js';
import disclaimer from '../../backend/lib/valueDisclaimer.json' with { type: 'json' };
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';

const uc = (id, name) => ({ No: id, Name: name, usecase: name, 'Business Domain': 'Sales', Subdomain: 'Demand', type: 'Opportunity', Statement: `Teams cannot see ${name} early. More.`,
  Solution: `A model scores ${name} daily.`, 'Business Value': `Planners act sooner on ${name}.`, Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.7, Priority: 8.9, Value: 4.5, Feasibility: 4.2 });
const ARGS = { businessName: 'Acme', useCases: [uc('N01-U01', 'Forecast demand'), uc('N01-U02', 'Price elasticity')], summary: ['Acme runs stores.'], foundations: [], language: 'English', date: '2026-11-26',
  values: { 'N01-U01': { amount: 1200000, currency: 'USD', status: 'calculated', yearly: [], factors: [] } } };
const PARTS = ['why', 'what', 'benefit', 'value'];

// The check a person cares about: an info graph page with the four labelled parts, each holding a graphic.
const infoGraphProblems = (pages) => {
  const ig = pages.filter((p) => p.kind === 'infographic');
  if (ig.length !== 1) return [`${ig.length} info graph pages`];
  const bad = [];
  for (const k of PARTS) {
    const part = new RegExp(`<div class="igbox" data-ig="${k}">([\\s\\S]*?)<!--/ig-->`).exec(ig[0].svg)?.[1] || '';
    if (!/class="iggfx"/.test(part) || !/<svg|class="igbar"|class="igflow"/.test(part)) bad.push(`part ${k} has no graphic`);
  }
  return bad;
};

test('REQ-593c: the info graph page is in the PDF by default, four parts each with a graphic; the planted bad inputs are caught', () => {
  assert.equal(defaultDocOptions().includeInfographic, true, 'the default option is on');
  assert.deepEqual(infoGraphProblems(agentPdfPages(ARGS)), []);
  assert.notDeepEqual(infoGraphProblems(agentPdfPages({ ...ARGS, includeInfographic: false })), [], 'planted: switched off is caught');
  const gutted = agentPdfPages(ARGS).map((p) => (p.kind === 'infographic' ? { ...p, svg: p.svg.replace(/class="iggfx"/g, 'class="x"') } : p));
  assert.notDeepEqual(infoGraphProblems(gutted), [], 'planted: a part without its graphic is caught');
});

test('REQ-593f: the PDF ends with the short business-value disclaimer on its last page', () => {
  const last = agentPdfPages(ARGS).at(-1);
  assert.equal(last.kind, 'closing');
  assert.ok(disclaimer.short.length > 0 && disclaimer.short.length < 100, 'the short text is short');
  assert.match(last.svg, /data-closing-disclaimer/);
  assert.ok(pageTextLines(last.svg).join(' ').replace(/\s+/g, ' ').includes(disclaimer.short), 'the short disclaimer text is on the last page');
  const first = agentPdfPages(ARGS)[0];
  assert.ok(!pageTextLines(first.svg).join(' ').includes(disclaimer.short), 'planted: a page without it is not mistaken for the last page');
});
