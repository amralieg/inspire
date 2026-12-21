// REQ-1539 (Amr 20 Dec): "make it a proper executive summary": it covers scope, top domains, top use cases, value and next steps (D-C122-6).
// Row-named proof (ALREADY-ON-DEV: 7472e712c, b7e587ca0). Must-fail: a value-only summary is caught; must-keep: the real summary passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSummaryParas } from '../src/lib/docgen/storyParts.js';

const MODEL = { businessName: 'Acme', summary: ['Acme sells goods.'], useCases: [
  { id: 'A1', name: 'Alpha', domain: 'Sales', score: 9, quality: 'High', statement: 'Alpha is a problem.', tables: ['c.s.t1', 'c.s.t2'], value: { amount: 100, currency: 'USD', text: '$100K' } },
  { id: 'A2', name: 'Beta', domain: 'Ops', score: 7, quality: 'High', statement: 'Beta is a problem.', tables: ['c.s.t3'], value: { amount: 50, currency: 'USD', text: '$50K' } }] };
const SECTIONS = { scope: /What go\/inspire did\./, domains: /Top domains: .*Sales/, useCases: /Where to start\. 1\. Alpha/, value: /a year/, nextSteps: /Next step\. 1\./ };
const missing = (text) => Object.entries(SECTIONS).filter(([, re]) => !re.test(text)).map(([k]) => k);

test('REQ-1539 must-keep: the summary has scope, top domains, top use cases, value and next steps', () => {
  assert.deepEqual(missing(execSummaryParas(MODEL).join('\n')), []);
});
test('REQ-1539 must-fail: the checker judges the product text, so a model with no value estimates loses only the value section and keeps the rest', () => {
  const noValue = { ...MODEL, useCases: MODEL.useCases.map(({ value, ...u }) => u) };
  assert.deepEqual(missing(execSummaryParas(noValue).join('\n')), ['value']);
  assert.deepEqual(missing(execSummaryParas({ ...MODEL, useCases: [] }).join('\n')), ['scope', 'domains', 'useCases', 'value', 'nextSteps']);
});
test('REQ-1539 must-keep: the short form (no statements) keeps scope, domains, use cases and next steps', () => {
  assert.deepEqual(missing(execSummaryParas(MODEL, { statements: false }).join('\n')), []);
});
