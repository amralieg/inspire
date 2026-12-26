// REQ-593f (Amr 30 Nov: the parts are Problem/Opportunity, Solution, Benefits, Value; one slide for the business value disclaimer, visible in the PDF;
// the PPTX has the use case details; PPTX and PDF carry the same content in two formats).
// Must-keep: both documents use the four names, show the disclaimer once, and list the same use cases in the same order. Must-fail: no old label survives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { ARGS, flat } from './c27x_fixture.mjs';

const disclaimer = createRequire(import.meta.url)('../../backend/lib/valueDisclaimer.json');
const OLD = />\s*(Statement|Business Value|Why we do it)\s*</;
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const zip = await JSZip.loadAsync(await buildAgentPptx(ARGS));
const slides = [];
for (let i = 1; zip.file(`ppt/slides/slide${i}.xml`); i += 1) {
  const xml = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
  slides.push({ kind: (/name="slide:([^:"]*)/.exec(xml) || [])[1] || '', runs: [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1])), xml });
}
const pdf = agentPdfPages(ARGS);

test('REQ-593f must-keep: PDF cards and PPTX use case slides name the parts Problem/Opportunity, Solution, Benefits', () => {
  const cards = pdf.filter((p) => p.kind === 'cards');
  assert.ok(cards.some((p) => />\s*Problem\/Opportunity\s*</.test(p.svg) && />\s*Solution\s*</.test(p.svg) && />\s*Benefits\s*</.test(p.svg)));
  const info = slides.filter((s) => s.kind === 'uc_info');
  assert.ok(info.length, 'use case slides exist');
  for (const s of info) for (const l of ['Problem/Opportunity', 'Solution', 'Benefits']) assert.ok(s.runs.some((r) => r.trim() === l), `${l} on a use case slide`);
});

test('REQ-593f must-fail: no old label (Statement, Business Value, Why we do it) is left in either document', () => {
  for (const p of pdf) assert.ok(!OLD.test(p.svg), `PDF ${p.kind} has an old label`);
  for (const s of slides) assert.ok(!s.runs.some((r) => /^(Statement|Business Value|Why we do it)$/.test(r.trim())), `slide ${s.kind} has an old label`);
});

test('REQ-593f must-keep: the business value disclaimer is on one PPTX slide and visible on the PDF value page', () => {
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const on = slides.filter((s) => norm(s.runs.join(' ')).includes(norm(disclaimer.full)));
  assert.equal(on.length, 1, 'exactly one slide holds the sentence');
  assert.equal(on[0].kind, 'disclaimer');
  assert.ok(pdf.filter((p) => /data-section="value"/.test(p.svg)).some((p) => flat(p.svg).includes(flat(disclaimer.full))), 'the PDF value page shows it');
});

test('REQ-593f must-keep: PPTX and PDF cover the same use cases in the same order', () => {
  const pdfIds = [...new Set(pdf.filter((p) => p.kind === 'cards').flatMap((p) => [...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((q) => q[1])))];
  const pptxIds = [...new Set(slides.filter((s) => s.kind === 'uc_info').map((s) => /name="slide:uc_info:([^"]+)"/.exec(s.xml)?.[1]))];
  assert.ok(pdfIds.length > 1);
  assert.deepEqual(pptxIds, pdfIds);
});
