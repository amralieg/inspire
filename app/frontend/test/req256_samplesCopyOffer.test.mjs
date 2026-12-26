import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { samplesCopyOffers } from '../src/lib/implementWizard.js';

test('256 a samples source gets a non-blocking copy offer on any step, others none', () => {
  for (const step of ['how', 'data', 'delivery']) {
    assert.deepEqual(samplesCopyOffers(['samples.nyc.trips', 'main.s.t'], step), [{ step, offer: 'Copy samples.nyc.trips into your catalog', blocks: false }]);
  }
  assert.deepEqual(samplesCopyOffers(['main.s.t'], 'how'), []);
  assert.deepEqual(samplesCopyOffers(undefined, 'how'), []);
});

test('256 the wizard renders the offer for its source tables on the current step', () => {
  const src = readFileSync(new URL('../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.match(src, /samplesCopyOffers\(sourceTables, step\)\.map\(/);
  assert.match(src, /data-samples-copy-offer/);
});
