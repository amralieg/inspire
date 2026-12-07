// REQ-594m: the exported PDF value page, the PPTX value slide notes and the Excel summary carry the three disclaimers beside the headline total.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { buildUseCasesXlsx } from '../src/lib/docgen/xlsxDoc.js';
import text from '../../backend/lib/valueDisclaimer.json' with { type: 'json' };

const full = (id, domain, sub, name) => ({
  No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: sub, type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${name.toLowerCase()} early enough. A second sentence explains more.`, Solution: `A model scores ${name.toLowerCase()} every day.`,
  'Business Value': `Planners act sooner on ${name.toLowerCase()}.`, Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer',
  Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.7, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
});
const UCS = [full('N01-U01', 'Sales', 'Demand', 'Forecast product demand'), full('N02-U01', 'Operations', 'Stock', 'Spot late suppliers')];
const VALUES = { 'N01-U01': { amount: 1200000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [] },
  'N02-U01': { amount: 450000, currency: 'USD', status: 'estimated', verb: 'AVOID RISK', story: '', factors: [] } };
const ARGS = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: ['Acme runs stores.'], foundations: [], language: 'English', date: '2026-11-26' };
const THREE = [text.full, text.overlap, text.realised];
const has = (s) => THREE.every((t) => s.replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').includes(t));

test('the PDF value page prints the three disclaimers with its headline total', () => {
  const page = agentPdfPages(ARGS).find((p) => p.kind === 'value');
  assert.ok(page, 'a value page');
  assert.ok(has(page.svg), 'all three on the value page');
});

test('the PPTX value slide carries the three disclaimers in its notes', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const notes = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  assert.ok(notes.some((x) => has(x)), 'one notes page holds all three');
});

test('the PPTX value slide prints the brief on the slide itself, under the headline total', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const slides = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  assert.ok(slides.some((x) => x.replace(/<[^>]+>/g, '').includes(text.brief)));
});

test('the Excel summary prints the three disclaimers beside the total value', async () => {
  const zip = await JSZip.loadAsync(new Uint8Array(await (await buildUseCasesXlsx(UCS, {}, '')).arrayBuffer()));
  const strings = await zip.file('xl/sharedStrings.xml').async('string');
  assert.ok(has(strings), 'all three in the workbook');
});
