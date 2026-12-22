import test from 'node:test';
import assert from 'node:assert/strict';
import { cardTitlesOfUseCase } from '../../src/lib/useCaseFields.js';

test('REQ-175: a record with no subtitle carries the technique in the subtitle under the plain name', () => {
  const { title, subtitle } = cardTitlesOfUseCase({ Name: 'Predict Customer Churn', name_with_technique: 'Predict Customer Churn using regression analysis' }, 0);
  assert.equal(title, 'Predict Customer Churn');
  assert.equal(subtitle, 'Predict Customer Churn using regression analysis');
});

test('REQ-175: the technique field alone fills the subtitle', () => {
  const { subtitle } = cardTitlesOfUseCase({ Name: 'Predict Customer Churn', 'Analytics Technique': 'Regression' }, 0);
  assert.equal(subtitle, 'Analytics Technique: Regression');
});
