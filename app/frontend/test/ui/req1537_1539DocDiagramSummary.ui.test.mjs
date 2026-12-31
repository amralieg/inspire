// REQ-1537 / REQ-1538 / REQ-1539 (c122b2): the use case diagram (the priority graph) gets real room in the generated documents,
// and the executive summary covers scope scanned, top domains, top use cases, value and next steps (it used to be the value only).
// A neutral fixture is built into a real PPTX and a real PDF page set; the diagram box and the summary text are measured.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../../src/lib/docgen/agentPptx.js';
import { agentPdfPages } from '../../src/lib/docgen/agentPdf.js';
import { execSummaryParas } from '../../src/lib/docgen/storyParts.js';

const uc = (id, domain, name, pr, fe) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.',
  'Business Value': 'Value.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 7 + pr / 10, Priority: pr, Value: 4, Feasibility: fe, 'Tables Involved': 'cat.sch.t1, cat.sch.t2' });
const UCS = [uc('N01-U01', 'Sales', 'Forecast demand', 8.9, 4.2), uc('N01-U02', 'Sales', 'Price by store', 6.1, 3.1), uc('N02-U01', 'Ops', 'Spot late suppliers', 7.4, 2.5)];
const ARGS = { businessName: 'Acme', useCases: UCS, values: {}, summary: ['Acme sells goods.'], foundations: [], language: 'English', date: '2026-12-05' };
const PAGE_H = 1123; const TEXT_W = 680; // A4 in CSS px, and the text width between the side margins
const textOf = (h) => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('REQ-1537: the PPTX has the diagram slide, the image at least 80% of the slide area', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const pres = await zip.file('ppt/presentation.xml').async('string');
  const [, W, H] = pres.match(/<p:sldSz cx="(\d+)" cy="(\d+)"/).map(Number);
  const slides = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  const own = slides.filter((x) => /name="overview:priority_graph"/.test(x));
  assert.equal(own.length, 1, 'one slide holds the diagram');
  const pic = own[0].match(/<p:pic>[\s\S]*?name="overview:priority_graph[^"]*"[\s\S]*?<a:ext cx="(\d+)" cy="(\d+)"/);
  assert.ok(pic, 'the diagram is a picture');
  assert.ok((pic[1] * pic[2]) / (W * H) >= 0.8, `diagram covers ${((pic[1] * pic[2]) / (W * H) * 100).toFixed(0)}% of the slide`);
});

test('REQ-1538: the PDF diagram is at least 45% of the page height and the full text width', () => {
  const pages = agentPdfPages(ARGS);
  const boxes = pages.flatMap((p) => [...p.svg.matchAll(/<svg[^>]*width="(\d+)" height="(\d+)"[^>]*data-chart="matrix"/g)].map((m) => [Number(m[1]), Number(m[2])]));
  assert.equal(boxes.length, 1, 'the PDF draws the diagram once');
  assert.ok(boxes[0][1] >= 0.45 * PAGE_H, `diagram height ${boxes[0][1]} of ${PAGE_H}`);
  assert.ok(boxes[0][0] >= TEXT_W - 1, `diagram width ${boxes[0][0]} of ${TEXT_W}`);
});

test('REQ-1539: the executive summary covers scope scanned, top domains, top use cases, value and next steps', () => {
  const all = execSummaryParas({ businessName: 'Acme', summary: ['Acme sells goods.'], useCases: [
    { id: 'A1', name: 'Alpha', domain: 'Sales', score: 9, quality: 'High', statement: 'Alpha is a problem.', tables: ['c.s.t1', 'c.s.t2'], value: { amount: 100, currency: 'USD', text: '$100K' } },
    { id: 'A2', name: 'Beta', domain: 'Ops', score: 5, quality: 'High', statement: 'Beta is a problem.', tables: ['c.s.t3'], value: { amount: 900, currency: 'USD', text: '$900K' } },
    { id: 'A3', name: 'Gamma', domain: 'Ops', score: 6, quality: 'High', statement: 'Gamma is a problem.', value: { amount: 500, currency: 'USD', text: '$500K' } }] }).join('\n');
  assert.match(all, /read the metadata of 1 schema and drew on 3 tables/, 'scope scanned');
  assert.match(all, /Top domains: Ops \(2 use cases, [^)]*\), Sales \(1 use case, [^)]*\)/, 'top domains with their counts and value');
  assert.match(all, /Where to start\. 1\. Beta/, 'top use cases');
  assert.match(all, /can capture \$1\.5K a year/, 'value');
  assert.match(all, /Next step\. 1\. Start with Beta/, 'next steps');
});

test('REQ-1539: the PDF executive summary page names the top domains with their use case counts', () => {
  const page = agentPdfPages(ARGS).find((p) => p.kind === 'exec');
  assert.match(textOf(page.svg), /Top domains: Sales \(2 use cases\), Ops \(1 use case\)/);
});

test('REQ-1539: the PPTX executive slide shows all five sections (scope, top domains, top use cases, value, next step)', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const xs = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  const slide = xs.find((x) => /name="summary:text"/.test(x));
  const text = [...slide.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ');
  assert.match(text, /The opportunity\./, 'value');
  assert.match(text, /What go\/inspire did\./, 'scope');
  assert.match(text, /Top domains: Sales/, 'top domains');
  assert.match(text, /Where to start\./, 'top use cases');
  assert.match(text, /Next step\./, 'next step');
});

test('REQ-1538: a non-English run without translated purpose text still has the PDF diagram', () => {
  const pages = agentPdfPages({ ...ARGS, language: 'French' });
  const boxes = pages.flatMap((p) => [...p.svg.matchAll(/<svg[^>]*width="(\d+)" height="(\d+)"[^>]*data-chart="matrix"/g)]);
  assert.equal(boxes.length, 1, 'the diagram page exists');
});

test('REQ-1537: the PPTX diagram slide keeps the header accent', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const xs = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  const own = xs.find((x) => /name="overview:priority_graph"/.test(x));
  assert.ok((own.match(/<p:sp>/g) || []).length >= 2, 'a title and the gold accent');
});

test('REQ-1537: the PPTX diagram is on a slide of its own: one picture, and no text but the title and slide number', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const xs = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  const own = xs.filter((x) => /name="overview:priority_graph"/.test(x));
  assert.equal(own.length, 1);
  assert.equal((own[0].match(/<p:pic>/g) || []).length, 1, 'the diagram is the only picture on its slide');
  const texts = [...own[0].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).filter((t) => !/^\d+$/.test(t));
  assert.equal(texts.length, 1, `only the title shares the slide with the diagram: ${texts.join(' | ')}`);
  assert.equal(xs.filter((x) => /name="overview:priority_graph/.test(x)).length, 1, 'no other slide repeats the diagram');
});
