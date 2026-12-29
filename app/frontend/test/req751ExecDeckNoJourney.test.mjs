import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = Object.entries(show.inspire).find(([k]) => k.startsWith('GET /api/inspire/results?'))[1].body.results.domains.flatMap((d) => d.use_cases);
const JOURNEY = [
  { step: 'Point of sale emits sales events', databricks_feature: 'Auto Loader', tables: ['main.sales.events'] },
  { step: 'Clean and join with stock', databricks_feature: 'Lakeflow pipelines', tables: ['main.sales.events', 'main.stock.levels'] },
  { step: 'Planner approves the reorder', databricks_feature: 'Databricks Apps', tables: [] },
];
const argsWith = (journeyOn) => ({ businessName: 'Retail', useCases: rows.map((u, i) => (journeyOn && i === 0 ? { ...u, 'Data Journey': JOURNEY } : u)), values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.'] });

const textOf = async (bytes) => {
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files).filter((n) => /^ppt\/(slides|notesSlides)\/[^/]+\.xml$/.test(n));
  return (await Promise.all(names.map((n) => zip.file(n).async('string')))).join(' ');
};

test('REQ-751 / REQ-561: the executive PPTX stays free of the technical section even when a use case carries a data journey', async () => {
  const withJourney = await textOf(await buildAgentPptx(argsWith(true)));
  const without = await textOf(await buildAgentPptx(argsWith(false)));
  assert.ok(withJourney.length > 1000, 'the deck has slide text');
  assert.equal(withJourney, without, 'the journey changes nothing in the deck');
  for (const t of ['Technical architecture and data journey', 'Point of sale emits sales events', 'Auto Loader', 'main.sales.events', 'main.stock.levels', 'Planner approves the reorder']) assert.ok(!withJourney.includes(t), `deck leaks: ${t}`);
});

test('REQ-751: the generated use case document carries the technical section, its Databricks steps and the user tables, while the deck above stays free of them', () => {
  const cards = agentPdfPages(argsWith(true)).filter((p) => p.kind === 'cards');
  const page = cards.find((p) => p.svg.includes('data-tech'));
  assert.ok(page, 'a use case document page has the technical section');
  for (const t of ['Technical architecture and data journey', 'Point of sale emits sales events', 'Auto Loader', 'Lakeflow pipelines', 'Databricks Apps', 'main.sales.events', 'main.stock.levels', 'Planner approves the reorder']) assert.ok(page.svg.includes(t), t);
  const flow = page.svg.slice(page.svg.indexOf('data-tech'));
  const nodes = [...flow.matchAll(/class="nd"/g)].map((m) => m.index);
  const arrows = [...flow.matchAll(/class="arw"/g)].map((m) => m.index);
  assert.equal(nodes.length, 3, 'one node per journey step');
  assert.equal(arrows.length, nodes.length - 1, 'an arrow joins each pair of nodes');
  arrows.forEach((a, i) => assert.ok(nodes[i] < a && a < nodes[i + 1], `arrow ${i + 1} sits between node ${i + 1} and node ${i + 2}`));
  const inNode = (i) => flow.slice(nodes[i], nodes[i + 1] ?? flow.length);
  const expected = [['Point of sale emits sales events', 'Auto Loader', 'main.sales.events'], ['Clean and join with stock', 'Lakeflow pipelines', 'main.stock.levels'], ['Planner approves the reorder', 'Databricks Apps']];
  expected.forEach((parts, i) => parts.forEach((t) => assert.ok(inNode(i).includes(t), `node ${i + 1} holds ${t}`)));
  assert.equal(cards.filter((p) => p.svg.includes('data-tech')).length, 1, 'only the use case that has a journey');
  assert.ok(!agentPdfPages(argsWith(false)).some((p) => p.kind === 'cards' && p.svg.includes('data-tech')), 'no journey, no technical section');
});
