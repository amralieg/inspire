// REQ-808: the executive summary stays within 300 words, counted as a reader counts (every whitespace token, numbers and "$100K" included).
// Fail-first: the old counter skipped tokens without two letters, so a summary of 318 tokens passed as under 300 and kept its long statements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSummaryParas } from '../../src/lib/docgen/storyParts.js';

const uc = (i) => ({ id: `B${i}`, name: `Name ${i}`, domain: `Dom ${i}`, score: 5, feasibility: 3, quality: 'High', statement: `${'word '.repeat(40)}end.`, value: { amount: 100 + i, currency: 'USD', text: `$${100 + i}K` } });
const model = { businessName: 'Acme', summary: ['Acme sells goods and faces rising costs.'], useCases: Array.from({ length: 9 }, (_, i) => uc(i)) };

test('REQ-808: at most 300 whitespace tokens, the top use cases lose their statements first', () => {
  const paras = execSummaryParas(model);
  assert.ok(paras.join(' ').split(/\s+/).filter(Boolean).length <= 300);
  assert.equal(paras.length, 5);
  assert.doesNotMatch(paras[3], /word word/, 'the statements went, the five paragraphs stay');
});

test('REQ-808 must-keep: a short summary keeps the statements', () => {
  const short = { ...model, useCases: model.useCases.slice(0, 3).map((u) => ({ ...u, statement: 'Short problem. More.' })) };
  assert.match(execSummaryParas(short)[3], /Short problem\./);
});
