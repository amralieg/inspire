// c138g28: the PPTX and infographic rows REQ-593c/f/g/g-2/g-3, REQ-625, REQ-631, REQ-751 are on dev; these cases pin the parts no other test pins
// (each has a must-keep and a must-fail side: the thing is there when asked for, and gone when it should be).
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';

const uc = (id, name, extra = {}) => ({ No: id, Name: name, usecase: name, 'Business Domain': 'Sales', Subdomain: 'Demand', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${name.toLowerCase()} early enough.`, Solution: `A model scores ${name.toLowerCase()} daily.`, 'Business Value': 'Planners act sooner.',
  Beneficiary: 'Planning lead', Sponsor: 'COO', 'Tables Involved': 'main.s.orders', Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.7, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
  KPIs: [{ name: 'Waste rate', direction: 'decrease', unit: '%' }], ...extra });
const Y = (n) => [1, 2, 3].map((k) => ({ year: k, low: n * k * 0.6, likely: n * k, high: n * k * 1.4 }));
const JOURNEY = [{ step: 'Ingest', feature: 'Auto Loader', tables: ['main.s.orders'] }, { step: 'Decide', feature: 'Databricks App', tables: ['main.s.orders'] }];
const UCS = [uc('N01-U01', 'Forecast demand', { 'Data Journey': JOURNEY }), uc('N01-U02', 'Price elasticity')];
const VALUES = { 'N01-U01': { amount: 1200000, yearly: Y(1200000), currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [] } };
const ARGS = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: ['Acme runs stores.'], foundations: [], language: 'English', date: '2026-11-26' };
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

async function read(args) {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args));
  const files = Object.keys(zip.files);
  const slides = [];
  for (let i = 1; files.includes(`ppt/slides/slide${i}.xml`); i += 1) {
    const xml = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
    const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
    const nf = /notesSlides\/(notesSlide\d+\.xml)/.exec(rels)?.[1];
    const notes = nf ? await zip.file(`ppt/notesSlides/${nf}`).async('string') : '';
    const chart = /charts\/(chart\d+\.xml)/.exec(rels)?.[1];
    slides.push({ xml, text: [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1])).join('\n'), notes: unxml(notes), chart: chart ? await zip.file(`ppt/charts/${chart}`).async('string') : '',
      kind: (/name="slide:([^:"]*)/.exec(xml) || [])[1] || '' });
  }
  return slides;
}
const slides = await read(ARGS);
const ucSlide = (s, id) => s.find((x) => /^uc_/.test(x.kind) && x.text.includes(id));

test('REQ-593g-2: the valued use case slide itself carries the three-year projection chart; the unvalued one has none', () => {
  const a = ucSlide(slides, 'AI01-UC01'); const b = ucSlide(slides, 'AI01-UC02');
  assert.ok(a && b, 'both use case slides exist');
  for (const y of ['Year 1', 'Year 2', 'Year 3']) assert.ok(a.chart.includes(y), `the chart on the slide has ${y}`);
  assert.equal(b.chart, '', 'the unvalued use case slide draws no chart');
});

test('REQ-593c: the deck ends with the At a glance infographic by default, and has none when the person turns it off', async () => {
  assert.ok(slides.some((s) => s.kind === 'infographic'), 'default: infographic slide present');
  const off = await read({ ...ARGS, options: { includeInfographic: false }, includeInfographic: false });
  assert.ok(!off.some((s) => s.kind === 'infographic'), 'off: no infographic slide');
});

test('REQ-751: the executive deck stays free of the technical journey (REQ-561); the data journey is not printed on any slide or note', () => {
  for (const s of slides) {
    assert.ok(!/Data Journey|Technical architecture|Auto Loader/i.test(s.text + s.notes), `${s.kind}: technical journey leaked into the deck`);
  }
  assert.equal(slides.length > 3, true, 'the deck is built');
});

test('REQ-625: the infographic keeps its four parts and an icon per part (colours: req631ExportColors.test.mjs)', () => {
  const svg = infographicFor(UCS[0], { orientation: 'landscape', scenario: 'journey' });
  for (const k of ['why', 'what', 'benefit', 'value']) assert.ok(new RegExp(`<g data-ig="${k}">`).test(svg), `part ${k}`);
  assert.ok((svg.match(/data-icon="/g) || []).length >= 4, 'an icon per part');
});
