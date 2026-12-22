import test from 'node:test';
import assert from 'node:assert/strict';
import { aiFunctionFallbacks } from '../src/lib/v130UseCase.js';

test('aiFunctionFallbacks lists the functions the probe found unavailable', () => {
  assert.deepEqual(aiFunctionFallbacks({ ai_function_fallbacks: ['ai_forecast', 'vector_search'] }), ['ai_forecast', 'vector_search']);
});

test('aiFunctionFallbacks is empty when the run recorded none', () => {
  assert.deepEqual(aiFunctionFallbacks({}), []);
  assert.deepEqual(aiFunctionFallbacks({ ai_function_fallbacks: 'x' }), []);
});
