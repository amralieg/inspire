// REQ-668 (Amr: "I WANT ONE PAGE PER USE CASE FOR EVERYTHING ... and one page per domain, and separator page"): cover, summary, per domain a separator + a one-page summary, then exactly one page per use case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const LONG = ' Likely near-term priorities include maintaining consistent product quality, optimizing production schedules to align with customer demand, controlling ingredient and labor costs, ensuring food safety and hygiene compliance, and building lasting customer loyalty across every channel we serve today.';
const rows = ROWS.slice(0, 4).map((r) => ({ ...r, ...Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v === 'string' && v.length > 40).map(([k, v]) => [k, v + LONG + LONG])) }));

test('REQ-668: page order and counts: cover, exec summary, 2 pages per domain, then one page per use case', () => {
  const pages = agentPdfPages({ ...ARGS, useCases: rows });
  const kinds = pages.map((p) => p.kind);
  const domains = new Set(rows.map((r) => String(r['Business Domain'] || r.domain || '').trim()));
  assert.equal(kinds[0], 'cover');
  assert.equal(kinds.filter((k) => k === 'cards').length, rows.length, 'exactly one page per use case even with very long text');
  assert.equal(kinds.filter((k) => k === 'domain').length, 2 * domains.size);
  for (const d of new Set(pages.filter((p) => p.kind === 'domain').map((p) => p.domain))) {
    const at = pages.findIndex((p) => p.kind === 'domain' && p.domain === d);
    assert.deepEqual(pages.slice(at, at + 2).map((p) => p.kind), ['domain', 'domain'], `domain ${d}: separator then summary`);
  }
});

test('REQ-668 must-keep: a use case is never split by shrinking to nothing: every page carries its use case id', () => {
  const pages = agentPdfPages({ ...ARGS, useCases: rows });
  for (const r of rows) assert.equal(pages.filter((p) => p.kind === 'cards' && String(p.svg).includes(String(r.No))).length, 1, r.No);
});
