import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';

const uc = (id, domain, name, pr, fe) => ({ No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.',
  'Business Value': 'Value.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 7 + pr / 10, Priority: pr, Value: 4, Feasibility: fe, 'Tables Involved': 'cat.sch.t1, cat.sch.t2' });
const ARGS = { businessName: 'Acme', useCases: [uc('N01-U01', 'Sales', 'Forecast demand', 8.9, 4.2), uc('N02-U01', 'Ops', 'Spot late suppliers', 7.4, 2.5)],
  values: {}, summary: ['Acme sells goods.'], foundations: [], language: 'English', date: '2026-12-05' };

test('REQ-1537: the PDF use case diagram takes at least 75% of its page and sits alone on it', () => {
  const pages = agentPdfPages(ARGS);
  const having = pages.filter((p) => /data-chart="matrix"/.test(p.svg));
  assert.equal(having.length, 1);
  const m = having[0].svg.match(/<svg[^>]*width="(\d+)" height="(\d+)"[^>]*data-chart="matrix"/);
  assert.ok(Number(m[2]) >= 0.75 * 1123, `diagram height ${m[2]} of 1123`);
  assert.equal((having[0].svg.match(/data-chart=/g) || []).length, 1, 'no other chart shares the page');
});
