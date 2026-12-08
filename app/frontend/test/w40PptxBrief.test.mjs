// W40 (REQ-593 D4-D6 + REQ-820): the PPTX summary is the short form of the five labelled paragraphs within a word budget; fitExecSummary without a budget is unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefExecSummary, execSummaryParas, fitExecSummary } from '../src/lib/docgen/storyParts.js';

const uc = (id, name, domain, amount) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', type: 'Risk', 'Analytics Technique': 'Forecasting',
  Statement: 'Teams cannot see this early enough; a second clause follows.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 8, ...(amount ? { value: amount } : {}) });
const model = { businessName: 'Acme', summary: ['Acme runs stores where margins move daily.', 'Forecasting and pricing are the first moves.'],
  useCases: [uc('N01-U01', 'Forecast product demand', 'Sales'), uc('N01-U02', 'Price elasticity by store', 'Sales'), uc('N02-U01', 'Spot late suppliers', 'Operations'), uc('N02-U02', 'Cover a quiet domain', 'Operations')] };
const words = (ps) => ps.join(' ').split(/\s+/).filter(Boolean).length;
const fit = (extra) => fitExecSummary(model, execSummaryParas(model), { sizes: [22], room: 1e9, measure: () => 0, ...extra });

test('the short form keeps the five labels, fits the budget and names up to 3 use cases under "Where to start"', () => {
  const { paras } = fit({ words: 55 });
  assert.equal(paras.length, 5);
  for (const l of ['The opportunity. ', 'The story. ', 'What go/inspire did. ', 'Where to start. ', 'Next step. ']) assert.ok(paras.some((p) => p.startsWith(l)), l);
  assert.ok(words(paras) <= 55, `${words(paras)} words`);
  const start = paras.find((p) => p.startsWith('Where to start. '));
  assert.ok(!/[()]|Inspire Score/.test(start), start);
  assert.match(start, /1\. .*2\. /);
});
test('without a budget the full summary is kept (PDF and Word)', () => {
  const { paras } = fit({});
  assert.equal(paras.join('\n'), execSummaryParas(model).join('\n'));
  assert.ok(words(paras) > 60);
  assert.ok(words(briefExecSummary(paras, 60)) <= 60);
});
