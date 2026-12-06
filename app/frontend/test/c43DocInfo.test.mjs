// C43 (REQ-667, REQ-662): the executive summary is situation, top use cases by value, value at stake, next steps; the wizard skips the content page
// when no document type uses it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSummaryParas } from '../src/lib/docgen/storyParts.js';
import { docPages, defaultDocOptions } from '../src/lib/docgen/docOptions.js';

const uc = (id, name, domain, amount, score, feasibility) => ({ id, name, domain, score, feasibility, quality: 'High', statement: `${name} is a problem. More detail.`,
  value: amount === null ? null : { amount, currency: 'USD', text: `$${amount}K` } });
const model = { businessName: 'Acme', summary: ['Acme sells goods.'], useCases: [
  uc('A1', 'Alpha', 'Sales', 100, 9, 3), uc('A2', 'Beta', 'Ops', 900, 5, 4), uc('A3', 'Gamma', 'Ops', 500, 6, 5), uc('A4', 'Delta', 'Ops', 50, 7, 2), uc('A5', 'Eps', 'Ops', null, 8, 5),
] };

test('REQ-667: four labelled paragraphs, top use cases ranked by value', () => {
  const p = execSummaryParas(model);
  assert.deepEqual(p.map((x) => x.split('.')[0]), ['Situation', 'Top use cases by value', 'Value at stake', 'Next steps']);
  assert.match(p[1], /1\. Beta .*2\. Gamma .*3\. Alpha /);
  assert.match(p[2], /1 use case has no value yet/);
  assert.match(p[3], /Start with Beta/);
});

test('REQ-667: with no value the top list says go/inspire Score', () => {
  const p = execSummaryParas({ ...model, useCases: model.useCases.map((u) => ({ ...u, value: null })) });
  assert.match(p[1], /^Top use cases by go\/inspire Score\. 1\. Alpha /);
});

test('REQ-662: no content page when only the infographic or Excel is picked', () => {
  const o = { ...defaultDocOptions('English', 2), layout: 'each' };
  assert.ok(!docPages({ ...o, kinds: ['infographic'] }).includes('include'));
  assert.ok(!docPages({ ...o, kinds: ['infographic', 'xlsx'] }).includes('include'));
  assert.ok(docPages({ ...o, kinds: ['infographic', 'pdf'] }).includes('include'));
});
