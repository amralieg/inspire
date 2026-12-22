import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../../src/lib/docgen/agentPptx.js';

const uc = (id, domain, name, pr, fe) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.',
  'Business Value': 'Value.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 7 + pr / 10, Priority: pr, Value: 4, Feasibility: fe, 'Tables Involved': 'cat.sch.t1, cat.sch.t2' });
const ARGS = { businessName: 'Acme', useCases: [uc('N01-U01', 'Sales', 'Forecast demand', 8.9, 4.2), uc('N01-U02', 'Sales', 'Price by store', 6.1, 3.1), uc('N02-U01', 'Ops', 'Spot late suppliers', 7.4, 2.5)],
  values: {}, summary: ['Acme sells goods.'], foundations: [], language: 'English', date: '2026-12-05' };

const diagramSlide = (xml, W, H) => {
  const pics = [...xml.matchAll(/<p:pic>[\s\S]*?<\/p:pic>/g)].map((m) => m[0]);
  const frames = (xml.match(/<p:graphicFrame>/g) || []).length;
  const diagram = pics.find((p) => /name="overview:priority_graph/.test(p));
  const ext = diagram?.match(/<a:ext cx="(\d+)" cy="(\d+)"/);
  const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).filter((t) => t.trim() && !/^\d+$/.test(t.trim()));
  return { pictures: pics.length, frames, share: ext ? (ext[1] * ext[2]) / (W * H) : 0, texts };
};

const own = (r) => r.pictures === 1 && r.frames === 0 && r.texts.length <= 1 && r.share >= 0.8;

test('REQ-1537: the generated PPTX gives the use case diagram a slide of its own, the picture at least 80% of the slide', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const [, W, H] = (await zip.file('ppt/presentation.xml').async('string')).match(/<p:sldSz cx="(\d+)" cy="(\d+)"/).map(Number);
  const xs = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  const hits = xs.filter((x) => /name="overview:priority_graph/.test(x)).map((x) => diagramSlide(x, W, H));
  assert.equal(hits.length, 1, 'one slide holds the diagram');
  assert.ok(own(hits[0]), `diagram slide: ${JSON.stringify(hits[0])}`);
});

test('REQ-1537 must-fail: a small diagram, or one sharing its slide with a table, is not a full slide', () => {
  const pic = (cx, cy) => `<p:pic><p:nvPicPr><p:cNvPr id="2" name="overview:priority_graph"/></p:nvPicPr><a:ext cx="${cx}" cy="${cy}"/></p:pic>`;
  assert.equal(own(diagramSlide(`<a:t>Title</a:t>${pic(6000, 3000)}`, 12000, 7000)), false);
  assert.equal(own(diagramSlide(`<a:t>Title</a:t>${pic(11000, 6000)}<p:graphicFrame>`, 12000, 7000)), false);
  assert.equal(own(diagramSlide(`<a:t>Title</a:t>${pic(11500, 6500)}`, 12000, 7000)), true);
});
