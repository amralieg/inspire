import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elasticityText } from '../src/lib/macroData.js';

test('REQ-451: the elasticity number names its unit', () => {
  assert.equal(elasticityText(1.25), '1.3x the change in the indicator');
  assert.equal(elasticityText(0), '0x the change in the indicator');
  const src = readFileSync(new URL('../src/components/value/StepMacro.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('{elasticityText(elasticity)}'));
});
