// REQ-668 (Amr: "I WANT ONE PAGE PER USE CASE FOR EVERYTHING, exactly one page, one page per domain, and a separator page"): the PDF is a cover,
// an executive summary, then per domain a separator page, a one-page domain summary and exactly one page per use case; nothing spills.
// layoutFaults reads the real page list; the must-fail cases plant a missing separator, a continuation page and a spill on the real list.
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
const ucIds = (p) => [...new Set([...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((m) => m[1]))];

function layoutFaults(pages, useCaseCount) {
  const out = [];
  if (pages[0]?.kind !== 'cover') out.push('first page is not the cover');
  const firstDomain = pages.findIndex((p) => p.kind === 'domain');
  const exec = pages.findIndex((p) => p.kind === 'exec');
  if (exec < 0 || exec > firstDomain) out.push('no executive summary before the domains');
  // every domain: separator, then its one-page summary, then use case pages only until the next separator
  pages.forEach((p, i) => {
    if (isSep(p) && !(pages[i + 1]?.kind === 'domain' && !isSep(pages[i + 1]))) out.push(`separator at ${i} is not followed by a domain summary`);
    if (p.kind === 'domain' && !isSep(p) && !isSep(pages[i - 1] || {})) out.push(`domain summary at ${i} has no separator before it`);
  });
  const cards = pages.filter((p) => p.kind === 'cards');
  if (cards.length !== useCaseCount) out.push(`${cards.length} use case pages for ${useCaseCount} use cases`);
  for (const [i, p] of cards.entries()) if (ucIds(p).length !== 1) out.push(`use case page ${i} holds ${ucIds(p).length} use cases`);
  const seen = cards.flatMap(ucIds);
  if (new Set(seen).size !== seen.length) out.push('a use case is on two pages');
  for (const p of pages) if (['cards', 'domain'].includes(p.kind) && !p.bleed && p.used > p.room) out.push(`a ${p.kind} page spills past its height`);
  return out;
}

test('REQ-668 must-keep: the real PDF is cover, executive summary, then separator, summary and one page per use case for each domain', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  assert.ok(pages.filter(isSep).length > 1 && pages.filter((p) => p.kind === 'cards').length === rows.length);
  assert.deepEqual(layoutFaults(pages, rows.length), []);
});

test('REQ-668 must-keep: use cases with very long texts are still one page each', () => {
  const long = (v) => (typeof v === 'string' && v.length > 20 ? Array(40).fill(v).join(' ') : v);
  const fat = rows.slice(0, 3).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, long(v)])));
  assert.deepEqual(layoutFaults(agentPdf.agentPdfPages({ ...ARGS, useCases: fat }), fat.length), []);
});

test('REQ-668 must-fail: a dropped separator, a second page for a use case and a spilling page are each caught', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  const sep = pages.findIndex(isSep);
  assert.ok(layoutFaults(pages.filter((_, i) => i !== sep), rows.length).some((f) => /no separator/.test(f)));
  const card = pages.findIndex((p) => p.kind === 'cards');
  const twice = [...pages.slice(0, card + 1), pages[card], ...pages.slice(card + 1)];
  assert.ok(layoutFaults(twice, rows.length).some((f) => /use case pages for|two pages/.test(f)));
  const spill = pages.map((p, i) => (i === card ? { ...p, used: p.room + 1, bleed: false } : p));
  assert.ok(layoutFaults(spill, rows.length).some((f) => /spills/.test(f)));
  assert.ok(layoutFaults(pages.slice(1), rows.length).some((f) => /cover/.test(f)));
});

test('REQ-668 must-fail-before: a use case with a very long name, texts and lists is modelled inside its one page, never past the tight-style fit', () => {
  const fatter = (v) => (typeof v === 'string' && v.length > 20 ? Array(40).fill(v).join(' ') : Array.isArray(v) ? Array(30).fill(v).flat() : v);
  const fat = rows.slice(0, 5).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, fatter(v)])));
  const pages = agentPdf.agentPdfPages({ ...ARGS, useCases: fat }).filter((p) => p.kind === 'cards');
  assert.equal(pages.length, fat.length);
  for (const p of pages) assert.ok(Number.isFinite(p.need) && p.need <= p.room * 1.2, `use case page modelled at ${p.need}px for a ${p.room}px page`);
});
