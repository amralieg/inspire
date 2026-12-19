// REQ-255 walker: the use case the walk opens must be a forecasting one (m255r7 opened an Optimization one and never saw the refusal).
import test from 'node:test';
import assert from 'node:assert/strict';
import { isForecastUseCase, refusalFailures } from '../walk255.mjs';

test('REQ-255 walker: only a Forecasting technique use case is walked', () => {
  assert.equal(isForecastUseCase('Details / Domain Logistics / Subdomain Return Management / Technique Optimization / 1. How to build'), false);
  assert.equal(isForecastUseCase('Details / Domain Logistics / Technique Forecasting / 1. How to build'), true);
  assert.equal(isForecastUseCase(''), false);
});

test('REQ-255 walker: refusal verdict still names both numbers', () => {
  assert.deepEqual(refusalFailures('17 distinct dates, at least 60. Build is blocked. Use a coarser period or more history.'), []);
});
