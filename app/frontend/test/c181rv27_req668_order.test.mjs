import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as agentPdf from '../src/lib/docgen/agentPdf.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = Object.entries(show.inspire).find(([k]) => k.startsWith('GET /api/inspire/results?'))[1].body.results.domains.flatMap((d) => d.use_cases);
const ARGS = { businessName: 'Retail', useCases: rows, values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.'] };
const isSep = (p) => p.kind === 'domain' && /class="opener sep"/.test(p.svg);

export const orderProblems = (pages) => {
  const out = [];
  if (pages[0]?.kind !== 'cover') out.push('cover is not first');
  const firstDomain = pages.findIndex((p) => p.kind === 'domain');
  const exec = pages.findIndex((p) => p.kind === 'exec');
  if (exec < 1 || exec > firstDomain) out.push('executive summary is not before the first domain');
  const seen = new Set();
  pages.forEach((p, i) => {
    if (!isSep(p)) return;
    seen.add(p.domain);
    const sum = pages[i + 1];
    if (!(sum?.kind === 'domain' && sum.domain === p.domain && !isSep(sum))) out.push(`domain ${p.domain}: separator is not followed by its summary`);
    let j = i + 2;
    while (pages[j]?.kind === 'cards' && pages[j].domain === p.domain) j++;
    if (j === i + 2) out.push(`domain ${p.domain}: no use case page after its summary`);
  });
  pages.forEach((p, i) => { if (p.kind === 'cards' && !(pages[i - 1] && (pages[i - 1].domain === p.domain))) out.push(`use case page ${i} is not inside its domain`); });
  return [out, seen.size].flat();
};

test('REQ-668: cover, executive summary, then per domain a separator, a one-page summary and that domain use cases, in that order', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  const domains = new Set(rows.map((r) => r['Business Domain'])).size;
  const problems = orderProblems(pages);
  assert.equal(problems.pop(), domains, 'a separator per domain');
  assert.deepEqual(problems, []);
  assert.equal(pages.filter((p) => p.kind === 'exec').length, 1);
});

test('REQ-668 must-fail: a use case page before its domain summary, or a missing separator, is caught', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  const at = pages.findIndex(isSep);
  const swapped = pages.slice(); [swapped[at + 1], swapped[at + 2]] = [swapped[at + 2], swapped[at + 1]];
  assert.ok(orderProblems(swapped).length > 1, 'summary/use case swapped');
  const domains = new Set(rows.map((r) => r['Business Domain'])).size;
  assert.notEqual(orderProblems(pages.filter((p, i) => i !== at)).pop(), domains, 'separator removed');
  assert.ok(orderProblems(pages.slice(1)).includes('cover is not first'));
});

test('REQ-668: exactly one page per use case and exactly one summary page per domain, nothing spills to a second page', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  const perDomain = new Map();
  rows.forEach((r) => perDomain.set(r['Business Domain'], (perDomain.get(r['Business Domain']) || 0) + 1));
  const cards = pages.filter((p) => p.kind === 'cards');
  assert.equal(cards.length, rows.length, 'cards pages equal use cases');
  const domainPages = pages.filter((p) => p.kind === 'domain');
  assert.equal(domainPages.length, perDomain.size * 2, 'a separator and one summary page per domain');
  const byDomain = new Map();
  cards.forEach((p) => byDomain.set(p.domain, (byDomain.get(p.domain) || 0) + 1));
  assert.deepEqual([...byDomain.values()].sort((a, b) => a - b), [...perDomain.values()].sort((a, b) => a - b), 'use case pages per domain match the use cases of that domain');
  pages.forEach((p, i) => { if (isSep(p)) assert.ok(!(pages[i + 2]?.kind === 'domain' && pages[i + 2].domain === p.domain), `domain ${p.domain}: summary does not spill to a second page`); });
  const ids = cards.map((p) => (p.svg || p.parts?.join('') || '')).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, 'no use case page repeated');
});
