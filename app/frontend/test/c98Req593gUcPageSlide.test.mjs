// REQ-593g (Amr 30 Nov): one PDF page and one PPTX slide for each use case, the use case ID in the title of each.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { displayId } from '../../shared/useCaseId.mjs';
import { agentPdfPages, pageTextLines } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';

const uc = (id, domain, name, score) => ({
  No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: 'Core', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${name.toLowerCase()} early enough.`, Solution: `A model scores ${name.toLowerCase()} daily.`,
  'Business Value': `Planners act sooner on ${name.toLowerCase()}.`, Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer',
  'Business Priority Alignment': 'Increase Revenue', 'Strategic Goals Alignment': 'Reduce Cost', 'Tables Involved': 'main.s.orders',
  Quality: 'High', 'Quality Score': 4.3, 'Inspire Score': score, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
});
const UCS = [uc('N01-U01', 'Sales', 'Forecast product demand', 8.7), uc('N01-U02', 'Sales', 'Price elasticity by store', 7.9),
  uc('N02-U01', 'Operations', 'Spot late suppliers', 8.2)];
const ARGS = { businessName: 'Acme', useCases: UCS, values: {}, summary: ['Acme runs stores.'], foundations: [], language: 'English', date: '2026-11-26' };
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('PDF: each use case has exactly one card page, alone on it, with its ID printed on the page', () => {
  const cards = agentPdfPages(ARGS).filter((p) => p.kind === 'cards');
  for (const u of UCS) {
    const id = displayId(u.No);
    const pages = cards.filter((p) => p.svg.includes(`data-uc="${id}"`));
    assert.equal(pages.length, 1, `${id} is on one page`);
    const others = new Set([...pages[0].svg.matchAll(/data-uc="([^"]+)"/g)].map((m) => m[1]));
    assert.deepEqual([...others], [id], `${id} shares its page with no other use case`);
    assert.ok(pageTextLines(pages[0].svg).some((l) => l.includes(id)), `${id} is printed on its page`);
  }
});

test('PPTX: each use case has exactly one slide whose title starts with its ID', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
  const files = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  const runsOf = async (f) => [...(await zip.file(f).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1]));
  const all = await Promise.all(files.map(runsOf));
  for (const u of UCS) {
    const id = displayId(u.No);
    const titled = all.filter((runs) => runs.some((r) => r.startsWith(`${id} · `) && r.includes(u.Name.split(' ')[0])));
    assert.equal(titled.length, 1, `${id} has one slide titled with its ID`);
  }
});
