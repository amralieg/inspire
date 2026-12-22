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
const JOURNEY = [
  { step: 'Point of sale emits sales events', databricks_feature: 'Auto Loader', tables: ['main.sales.events'] },
  { step: 'Clean and join with stock', databricks_feature: 'Lakeflow pipelines', tables: ['main.sales.events', 'main.stock.levels'] },
  { step: 'Planner approves the reorder', databricks_feature: 'Databricks Apps', tables: [] },
];
const argsWith = (journeyOn) => ({ businessName: 'Retail', useCases: rows.map((u, i) => (journeyOn && i === 0 ? { ...u, 'Data Journey': JOURNEY } : u)), values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.'] });
const cardsOf = (pages) => pages.filter((p) => p.kind === 'cards');

test('REQ-751: the PDF page of a use case with a data journey carries the technical architecture, its steps, Databricks features and its own tables', () => {
  const cards = cardsOf(agentPdf.agentPdfPages(argsWith(true)));
  const page = cards.find((p) => p.svg.includes('data-tech'));
  assert.ok(page, 'a technical section is on a use case page');
  for (const t of ['Technical architecture and data journey', 'Point of sale emits sales events', 'Auto Loader', 'main.sales.events', 'main.stock.levels', 'Planner approves the reorder']) assert.ok(page.svg.includes(t), t);
  assert.equal(cards.filter((p) => p.svg.includes('data-tech')).length, 1, 'only the use case that has a journey gets one');
});

test('REQ-751 must-keep: the journey never adds a page, and a use case without a journey gets no technical section', () => {
  const withJ = agentPdf.agentPdfPages(argsWith(true));
  const without = agentPdf.agentPdfPages(argsWith(false));
  assert.equal(withJ.length, without.length);
  assert.equal(cardsOf(withJ).length, rows.length);
  assert.equal(cardsOf(without).filter((p) => p.svg.includes('data-tech')).length, 0);
  assert.ok(cardsOf(withJ).every((p) => p.bleed || p.used <= p.room), 'no page spills');
});
