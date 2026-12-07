// REQ-806 (W63): a 600 use case run stays usable. The run plan, the deck and the document pages of a generated 600 use case run build inside their budgets.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { planRuns } from '../src/lib/runPlanner.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const base = show.inspire['GET /api/inspire/results?session_id=2001'].body.results.domains.flatMap((d) => d.use_cases);
const N = 600;
const rows = Array.from({ length: N }, (_, i) => ({ ...base[i % base.length], No: `P${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String((i % 20) + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}` }));
const values = Object.fromEntries(rows.map((r, i) => [r.No, { amount: 500000 + i * 1000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'Acting on it returns a yearly gain.',
  yearly: [1, 2, 3].map((year) => ({ year, low: 1e5 * year, likely: 2e5 * year, high: 3e5 * year })), factors: [] }]));
const ARGS = { businessName: 'Retail', useCases: rows, values, language: 'English', date: '2026-12-06', foundations: [], summary: ['Retail sells through stores and the web.'] };
const ms = async (fn) => { const t = performance.now(); const out = await fn(); return [out, performance.now() - t]; };
const SAVE_CAP = 8 * 1024 * 1024; // backend/lib/docFiles.js DOC_MAX_BYTES

test('REQ-806: the Match run plan of 1200 use cases and 1200 phrases is built in under 600 ms', () => {
  const fqn = (s, n) => Array.from({ length: n }, (_, i) => `main.${s}.t${i}`);
  const input = { runType: 'Match', hubs: [], links: [], tables: [], domains: Array.from({ length: 60 }, (_, d) => ({ name: `D${d}`, tables: fqn(`s${d}`, 25), signal: d })),
    userUseCases: Array.from({ length: 1200 }, (_, i) => ({ ref: `u${i}`, text: `Use case number ${i} about things`, tables: fqn(`s${i % 60}`, 4) })),
    phrases: Array.from({ length: 1200 }, (_, i) => `phrase ${i}`) };
  const t = performance.now();
  const plan = planRuns(input);
  const took = performance.now() - t;
  assert.equal(plan.useCaseTotal, 1200);
  assert.equal(plan.notUsed.length, 1200, 'no phrase sits in a use case text, so every one is listed as not used');
  assert.ok(took < 600, `the plan took ${Math.round(took)} ms`);
});

test('REQ-806: the deck of 600 use cases builds in under 60 s and compresses under the save cap', { timeout: 120000 }, async () => {
  const [bytes, took] = await ms(() => buildAgentPptx(ARGS));
  assert.ok(took < 60000, `the deck took ${Math.round(took)} ms`);
  const zip = await (await JSZip.loadAsync(bytes)).generateAsync({ type: 'uint8array', compression: 'DEFLATE' }); // the browser compresses the deck; Node does not
  assert.ok(zip.length < SAVE_CAP, `the compressed deck is ${zip.length} bytes`);
});

test('REQ-806: the document pages of 600 use cases are drawn in under 60 s', { timeout: 120000 }, async () => {
  const [pages, took] = await ms(() => agentPdfPages(ARGS));
  assert.ok(pages.length > N, `${pages.length} pages`);
  assert.ok(took < 60000, `the pages took ${Math.round(took)} ms`);
});
