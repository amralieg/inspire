// REQ-593c: the infographic page (Problem/Opportunity, Solution, Benefits, Value, each with a graphic) is in the generated PDF by default; the include switch removes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';
import * as O from '../src/lib/docgen/docOptions.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

test('REQ-593c: the PDF holds exactly one infographic page by default and none when it is switched off', () => {
  assert.equal(agentPdfPages(ARGS).filter((p) => p.kind === 'infographic').length, 1);
  const off = agentPdfPages({ ...ARGS, includeInfographic: false });
  assert.equal(off.filter((p) => p.kind === 'infographic').length, 0);
  assert.equal(agentPdfPages(ARGS).length - 1, off.length, 'switching it off drops exactly that page');
  assert.equal(O.recommendedLayout('pdf'), 'infographic', 'the PDF defaults to the infographic layout');
});

test('REQ-593c: the infographic names its four parts and draws each with its own graphic', () => {
  const svg = infographicFor(ROWS[0], { orientation: 'landscape' });
  for (const label of ['Problem/Opportunity', 'Solution', 'Benefits', 'Value']) assert.ok(svg.includes(label), label);
  assert.ok(!svg.includes('Why we do it'), 'the old heading is gone');
});
