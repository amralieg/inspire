// REQ-593c (Amr 29 Nov: the infographic shows what, why, benefit and value, each with a graphic, and the person can include it in the generated PDF, on by default).
// Must-keep: by default the PDF and the PPTX end with the At a glance page whose four parts each draw a graphic. Must-fail: turned off, neither has it.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { ARGS } from './c27x_fixture.mjs';

const kinds = (args) => agentPdfPages(args).map((p) => p.kind);
async function pptxKinds(args) {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args));
  const out = [];
  for (let i = 1; zip.file(`ppt/slides/slide${i}.xml`); i += 1) out.push((/name="slide:([^:"]*)/.exec(await zip.file(`ppt/slides/slide${i}.xml`).async('string')) || [])[1] || '');
  return out;
}

test('REQ-593c must-keep: the PDF includes the infographic page by default, with four parts and a graphic in each', () => {
  assert.ok(kinds(ARGS).includes('infographic'), 'default PDF has the infographic page');
  const svg = agentPdfPages(ARGS).find((p) => p.kind === 'infographic').svg;
  for (const label of ['Problem/Opportunity', 'Solution', 'Benefits', 'Value']) assert.ok(svg.includes(label), `part ${label}`);
  assert.ok((svg.match(/<svg|<path|<circle|<rect/g) || []).length >= 8, 'the parts are drawn as graphics');
});

test('REQ-593c must-keep: the document options default to including the infographic', () => {
  const d = defaultDocOptions();
  assert.equal(d.includeInfographic, true);
});

test('REQ-593c must-fail: with the infographic turned off the PDF has no such page', () => {
  assert.ok(!kinds({ ...ARGS, includeInfographic: false }).includes('infographic'));
});

test('REQ-593c: the deck follows the PDF, with the infographic by default and without it when off', async () => {
  assert.ok((await pptxKinds(ARGS)).includes('infographic'));
  assert.ok(!(await pptxKinds({ ...ARGS, includeInfographic: false })).includes('infographic'));
});

test('REQ-593c: each of the four parts (why, what, benefit, value) carries its own graphic, a tile with an icon and a bar chart or a step flow', () => {
  const values = Object.fromEntries(ARGS.useCases.slice(0, 6).map((u, i) => [u.No || u.id, { amount: 1000000 + i, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'x', yearly: [], factors: [] }]));
  const svg = agentPdfPages({ ...ARGS, values }).find((p) => p.kind === 'infographic').svg;
  const parts = Object.fromEntries(['why', 'what', 'benefit', 'value'].map((k) => {
    const from = svg.indexOf(`data-ig="${k}"`);
    return [k, svg.slice(from, svg.indexOf('<!--/ig-->', from) > from ? svg.indexOf('<!--/ig-->', from) : svg.indexOf('data-ig=', from + 10))];
  }));
  for (const [k, html] of Object.entries(parts)) {
    assert.ok(html.length > 0, `part ${k} exists`);
    assert.match(html, /class="igtile"><svg/, `part ${k} has an icon tile`);
    assert.match(html, /class="igbar"|class="igflow"/, `part ${k} has a bar chart or a step flow`);
  }
  assert.match(parts.benefit, /class="igflow"/, 'the benefit part is drawn as a flow');
  for (const k of ['why', 'what', 'value']) assert.match(parts[k], /class="igbar"/, `part ${k} is drawn as bars`);
});
