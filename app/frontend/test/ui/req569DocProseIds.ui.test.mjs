import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultDocOptions } from '../../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';

const UC = { No: 'N01-U01', Name: 'Predict delay risk', Statement: 'Builds on N01-U02 and N10-U11 to rank orders.', Solution: 'Extends N01-U02 with a score.', Subdomain: 'Ops', inspire_score: '9.1', domain: 'Ops' };

test('REQ-569: an old use case id inside a document text prints as AIx-UCx, like the id column', () => {
  const m = buildDocModel({ businessName: 'A', useCases: [UC], values: {}, options: defaultDocOptions('English') });
  const u = m.useCases[0];
  assert.equal(u.id, 'AI01-UC01');
  assert.match(u.statement, /AI01-UC02 and AI10-UC11/);
  assert.doesNotMatch(`${u.statement} ${u.solution}`, /\bN\d+-U\d+\b/);
});

test('REQ-569: text without an id is unchanged', () => {
  const m = buildDocModel({ businessName: 'A', useCases: [{ ...UC, Statement: 'Rank orders by delay risk.' }], values: {}, options: defaultDocOptions('English') });
  assert.equal(m.useCases[0].statement, 'Rank orders by delay risk.');
});
