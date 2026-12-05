// C44 (REQ-809, REQ-810): the priority graph is on the generated PPTX overview and on the catalog's Summary sheet, and every circle
// is labelled with the UC part of the use case id only (AI001UC025 -> UC025).
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { ucPartOf } from '../../shared/useCaseId.mjs';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { buildXlsx } from '../src/lib/docgen/xlsxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { portfolioChartSvg } from '../src/lib/docgen/designs/ucCharts.js';

const uc = (id, domain, name, pr, fe) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.', 'Business Value': 'Value.',
  Quality: 'High', 'Quality Score': 4, 'Inspire Score': 7 + pr / 10, Priority: pr, Value: 4, Feasibility: fe });
const UCS = [uc('AI001UC001', 'Sales', 'Forecast demand', 8.9, 4.2), uc('AI001UC002', 'Sales', 'Price by store', 6.1, 3.1), uc('AI001UC025', 'Ops', 'Spot late suppliers', 7.4, 2.5)];
const ARGS = { businessName: 'Acme', useCases: UCS, values: {}, summary: ['Acme.'], foundations: [], language: 'English', date: '2026-12-05' };
const labels = (svg) => [...svg.matchAll(/<text[^>]*>(UC\d+|U\d+)<\/text>/g)].map((x) => x[1]);
const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));

test('(a) the PPTX portfolio overview slide holds the priority graph, circles labelled with the UC part', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const slide = (await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')))).find((x) => x.includes('name="slide:portfolio"'));
  assert.ok(slide && slide.includes('overview:priority_graph'), 'the overview slide has the priority graph picture');
  const svgs = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/media\/.*\.(svg|png)$/.test(f)).map((f) => zip.file(f).async('string')));
  const chart = svgs.find((x) => x.includes('data-chart="matrix"'));
  assert.ok(chart, 'the chart svg is in the file');
  assert.deepEqual(labels(chart).sort(), ['UC001', 'UC002', 'UC025']);
});

test('(b) the catalog Summary sheet holds the priority graph picture', async () => {
  const m = buildDocModel({ businessName: 'Acme', useCases: UCS, values: {}, options: defaultDocOptions('English') });
  const seen = [];
  const blob = await buildXlsx({ ...m, nova: null }, ['id', 'name'], null, UCS, [], [], 'xlsx', { chartPng: async (svg) => { seen.push(svg); return PNG; } });
  const zip = await JSZip.loadAsync(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(seen.length, 1);
  assert.deepEqual(labels(seen[0]).sort(), ['UC001', 'UC002', 'UC025']);
  const media = await Promise.all(Object.keys(zip.files).filter((f) => /^xl\/media\/image/.test(f)).map((f) => zip.file(f).async('uint8array')));
  assert.ok(media.some((b) => b.length === PNG.length && b.every((v, i) => v === PNG[i])), 'the chart picture is embedded');
});

test('(c) every circle label is UC plus three digits for AIxxxUCyyy ids', () => {
  const svg = portfolioChartSvg('matrix', UCS.map((u) => ({ id: u.No, name: u.Name, priorityScore: u.Priority, feasibility: u.Feasibility })), { w: 520, h: 260 });
  const got = labels(svg);
  assert.equal(got.length, 3);
  for (const l of got) assert.match(l, /^UC\d{3}$/);
});

test('(d) ucPartOf', () => {
  assert.equal(ucPartOf('AI001UC025'), 'UC025');
  assert.equal(ucPartOf('AI01-UC02'), 'UC02');
  assert.equal(ucPartOf('N01-U02'), 'U02');
  assert.equal(ucPartOf('P01-U01'), 'U01');
  assert.equal(ucPartOf(' AI012UC103 '), 'UC103');
  assert.equal(ucPartOf(''), '');
});
