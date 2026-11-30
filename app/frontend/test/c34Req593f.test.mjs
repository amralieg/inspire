// REQ-593f (Amr 30 Nov: "add one slide for business value disclaimer, and in pdf make is visible"). Fails on f29591031.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS, flat } from './c27x_fixture.mjs';

const require = createRequire(import.meta.url);
const disclaimer = require('../../backend/lib/valueDisclaimer.json');

test('the value section page of the PDF shows the business-value disclaimer', () => {
  const pages = agentPdfPages(ARGS).filter((p) => /data-section="value"/.test(p.svg));
  assert.ok(pages.length, 'a value section page');
  assert.ok(pages.some((p) => flat(p.svg).includes(flat(disclaimer.full))), 'value page carries the disclaimer full text');
});

// REQ-593f (Amr 30 Nov: "change the theme ... to: Problem/Opportunity, Solution, Benefits, Value"): the use-case cards use the same four names, and the
// infographic Solution box shows a use case's solution, not its problem statement. Fails on db5284727.
test('the use-case cards read Problem/Opportunity, Solution, Benefits (no Statement or Business Value label)', () => {
  const cards = agentPdfPages(ARGS).filter((p) => p.kind === 'cards');
  assert.ok(cards.length, 'cards pages');
  for (const p of cards) {
    assert.ok(!/>\s*(Statement|Business Value)\s*</.test(p.svg), `p.${p.kind}: an old label is left`);
  }
  assert.ok(cards.some((p) => />\s*Problem\/Opportunity\s*</.test(p.svg) && />\s*Benefits\s*</.test(p.svg)), 'the new labels are on the cards');
});

test('the infographic Solution box shows a solution text', () => {
  const ig = agentPdfPages(ARGS).find((p) => p.kind === 'infographic');
  assert.ok(ig, 'an infographic page');
  const text = flat(ig.svg);
  assert.ok(ROWS.some((r) => r.Solution && text.includes(flat(r.Solution).slice(0, 30))), 'a use case solution is on the infographic page');
  assert.ok(!ROWS.some((r) => r.Statement && text.includes(flat(r.Statement).slice(0, 30))), 'no problem statement stands in for the solution');
});
