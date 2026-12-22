import test from 'node:test';
import assert from 'node:assert/strict';
import { inspireScoreFromUc } from '../../src/lib/useCaseFields.js';
import { catalogRow } from '../../src/lib/useCaseFacets.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../../src/lib/docgen/docOptions.js';

const MATCHED = { No: 'N01-U01', Name: 'Forecast branch sales', Statement: 's', Solution: 'x', domain: 'Sales', inspire_score: '9.4', quality_score: '4', priority_score: '9', inspire_match_score: 3 };
const DISCOVERED = { No: 'N02-U01', Name: 'Predict churn', Statement: 's', Solution: 'x', domain: 'CRM', inspire_score: '8.2' };

test('REQ-765: a matched use case is scored by its match score (0-10) on the Results page, not its discovery score', () => {
  assert.equal(inspireScoreFromUc(MATCHED), 3);
  assert.equal(catalogRow(MATCHED, 0).inspire, 3, 'the Results list sorts and filters on the match score');
});

test('REQ-765: the documents of a match run carry the same match score as the Results page', () => {
  const model = buildDocModel({ businessName: 'A', useCases: [MATCHED, DISCOVERED], values: {}, options: defaultDocOptions('English') });
  const scores = model.useCases.map((u) => u.score);
  assert.ok(scores.includes(3) && !scores.includes(9.4), JSON.stringify(scores));
});

test('REQ-765: a discovered use case keeps its go/inspire score', () => {
  assert.equal(inspireScoreFromUc(DISCOVERED), 8.2);
  assert.equal(catalogRow(DISCOVERED, 0).inspire, 8.2);
});
