// REQ-593g-2 (Amr 30 Nov): the 3-year projection (low, likely, high a year) is on the one-page-per-use-case PDF page and the one-slide-per-use-case PPTX slide,
// not only in the value story page or the speaker notes. A use case with no value shows no projection.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { displayId } from '../../shared/useCaseId.mjs';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const uc = (id, name) => ({
  No: id, Name: name, usecase: name, 'Business Domain': 'Logistics', Subdomain: 'Delivery', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: 'Planners cannot see late deliveries early.', Solution: 'A model flags late deliveries daily.', 'Business Value': 'Fewer expedited shipments.',
  Beneficiary: 'Planner', Sponsor: 'COO', 'Business Priority Alignment': 'Increase Revenue', Quality: 'High', 'Quality Score': 4.3,
  'Inspire Score': 8.7, Priority: 8.9, Value: 4.5, Feasibility: 4.2, 'Tables Involved': 'main.s.orders',
});
const YEARS = [1, 2, 3].map((year) => ({ year, low: 100000 * year, likely: 777000 * year, high: 900000 * year }));
const UCS = [uc('P01-U01', 'Predict late deliveries'), uc('P01-U02', 'Cover a quiet depot')];
const VALUES = { 'P01-U01': { amount: 1200000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'Fewer late trucks.', yearly: YEARS,
  factors: [{ name: 'Expediting', share: 1, formula: '1 times' }] } };
const ARGS = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: ['Acme ships.'], foundations: [], language: 'English', date: '2026-11-30' };
const flat = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('REQ-593g-2 PDF: the valued use case card page carries the projection; the unvalued one does not', () => {
  const cards = agentPdfPages(ARGS).filter((p) => p.kind === 'cards');
  const page = (id) => cards.find((p) => p.svg.includes(`data-uc="${displayId(id)}"`));
  assert.ok(page('P01-U01') && page('P01-U02'));
  const t = flat(page('P01-U01').svg);
  assert.match(t, /Projection/);
  assert.match(t, /777,000|\$777K|777K/, 'the likely amount of year 1 is printed');
  assert.doesNotMatch(flat(page('P01-U02').svg), /Projection/);
});

test('REQ-593g-2 PPTX: the valued use case slide shows the projection on the slide itself (not only in notes); the unvalued one does not', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const slides = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map(async (f) => flat(await zip.files[f].async('string'))));
  const valued = slides.filter((t) => t.includes(displayId('P01-U01') + ' · Predict late deliveries'));
  assert.ok(valued.length >= 1, 'a slide for the valued use case');
  // The slide holds the Value by year bar chart (Year 1-3) with each year's likely amount printed over its bar; low and high are in the speaker notes (60-word slide cap).
  assert.ok(valued.some((t) => /777K|777,000/.test(t) && /1\.6M|1\.55M|1,554,000/.test(t) && /2\.3M|2\.33M|2,331,000/.test(t)), 'the three yearly likely amounts are printed on the slide');
  const charts = Object.keys(zip.files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f));
  assert.ok(charts.length >= 1, 'a native Year 1-3 chart is on the slide');
  const notes = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f)).map(async (f) => flat(await zip.files[f].async('string'))));
  assert.ok(notes.some((t) => /Year 1: Low/.test(t) && /High/.test(t)), 'the notes carry the whole Low, Likely, High table');
  const plain = slides.filter((t) => /Cover a quiet depot/.test(t));
  assert.ok(plain.length >= 1 && plain.every((t) => !/777K|1\.55M/.test(t)), 'the unvalued use case slide has no projection');
});
