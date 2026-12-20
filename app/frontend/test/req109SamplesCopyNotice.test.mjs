// REQ-109: Discover on samples.* must offer the copy step before Start, not after the run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
const inSamples = new Function(`${src.match(/const inSamples = .*;/)[0]}; return inSamples;`)();

test('REQ-109: a pick of the samples catalog, or of any samples.<schema> or table, counts as a samples pick; an owned catalog does not', () => {
  for (const pick of ['samples', 'samples.nyctaxi', 'samples.tpch.orders']) assert.equal(inSamples([pick]), true, pick);
  for (const pick of ['main', 'main.samples', 'samples_copy', 'my.samples.t']) assert.equal(inSamples([pick]), false, pick);
  assert.equal(inSamples(['main', 'samples.tpch']), true);
  assert.equal(inSamples(undefined), false);
});

test('REQ-109: the samples notice names CREATE TABLE ... AS SELECT and is part of the Data step checks, which render before Start', () => {
  assert.match(src, /const SAMPLES_NOTICE = '[^']*CREATE TABLE \.\.\. AS SELECT[^']*';/);
  assert.match(src, /const dataChecks = \[[^\n]*inSamples\(draft\.chosen\) \? \[SAMPLES_NOTICE\]/);
});
