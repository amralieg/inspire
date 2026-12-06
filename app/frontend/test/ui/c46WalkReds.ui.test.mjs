// c46 walk RED T-593-D6-01: the PPTX summary slide holds at most 60 words even when the story's first sentence is long and the notice bar and tiles leave little room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { briefExecSummary } from '../../src/lib/docgen/storyParts.js';

const wc = (ps) => ps.join(' ').split(/\s+/).filter(Boolean).length;
test('T-593-D6-01: a 19-word story sentence gives way when the slide budget is 22 words', () => {
  const paras = ['The opportunity. Acme runs stores where margins move daily.',
    'The story. Acme operates in an environment where the precision and reliability of financial data are paramount for every decision it makes today.',
    'What Inspire did. Inspire read the names and comments of your tables, then wrote use cases.',
    'Where to start. 1. Recover Accounts 2. Stress Test Losses 3. Price Items',
    'Next step. 1. Start with the top use case, then build it.'];
  assert.ok(wc(briefExecSummary(paras, 22)) <= 22, String(wc(briefExecSummary(paras, 22))));
});
