// REQ-1538 (Amr 20 Dec): "half page in the pdf": the use case diagram is at least 45% of the page height and the full text width.
// Row-named proof (ALREADY-ON-DEV: 7472e712c, cb82de53); must-fail: a diagram under 45% is caught; must-keep: the real PDF passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';

const uc = (id, domain, name, pr, fe) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.',
  'Business Value': 'Value.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 7 + pr / 10, Priority: pr, Value: 4, Feasibility: fe, 'Tables Involved': 'cat.sch.t1' });
const ARGS = { businessName: 'Acme', useCases: [uc('N01-U01', 'Sales', 'Forecast demand', 8.9, 4.2), uc('N02-U01', 'Ops', 'Spot late suppliers', 7.4, 2.5)], values: {}, summary: ['Acme sells goods.'], foundations: [], language: 'English', date: '2026-12-05' };
const PAGE_H = 1123; const TEXT_W = 680;
const boxes = (pages) => pages.flatMap((p) => [...p.svg.matchAll(/<svg[^>]*width="(\d+)" height="(\d+)"[^>]*data-chart="matrix"/g)].map((m) => [Number(m[1]), Number(m[2])]));
const fits = ([w, h]) => h >= 0.45 * PAGE_H && w >= TEXT_W - 1;

test('REQ-1538 must-keep: the PDF draws the diagram once, at least 45% of the page height and the full text width', () => {
  const b = boxes(agentPdfPages(ARGS));
  assert.equal(b.length, 1);
  assert.ok(fits(b[0]), `diagram ${b[0]} of ${TEXT_W}x${PAGE_H}`);
});
test('REQ-1538 must-fail: the 45% check judges the product box, so a single-use-case run is held to the same size and a short box is rejected', () => {
  const b = boxes(agentPdfPages({ ...ARGS, useCases: ARGS.useCases.slice(0, 1) }));
  assert.equal(b.length, 1);
  assert.ok(fits(b[0]), `diagram ${b[0]}`);
  assert.equal(fits([b[0][0], Math.round(0.4 * PAGE_H)]), false, 'the same width at 40% of the page is rejected');
});
test('REQ-1538 must-keep: a long run (many use cases) still draws one full-width half-page diagram', () => {
  const many = Array.from({ length: 30 }, (_, i) => uc(`N${i}-U01`, `D${i % 5}`, `Case ${i}`, 5 + (i % 5), 2 + (i % 3)));
  const b = boxes(agentPdfPages({ ...ARGS, useCases: many }));
  assert.equal(b.length, 1);
  assert.ok(fits(b[0]), `diagram ${b[0]}`);
});
test('REQ-1538 must-keep: a non-English run without translated purpose text still gets the diagram', () => {
  assert.equal(boxes(agentPdfPages({ ...ARGS, language: 'French' })).filter(fits).length, 1);
});
