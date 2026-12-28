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
