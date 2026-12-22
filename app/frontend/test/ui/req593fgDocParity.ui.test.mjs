import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../../src/lib/docgen/agentPptx.js';
import { agentPdfPages } from '../../src/lib/docgen/agentPdf.js';
import disclaimer from '../../../backend/lib/valueDisclaimer.json' with { type: 'json' };

const uc = (id, name) => ({ No: id, Name: name, usecase: name, 'Business Domain': 'Sales', Subdomain: 'S', Statement: `${name} statement.`, Solution: 'A model.', 'Business Value': 'Value.', Quality: 'High', 'Quality Score': 4, 'Inspire Score': 8, Priority: 8, Value: 4, Feasibility: 4, 'Tables Involved': 'cat.sch.t1' });
const YEARLY = [{ year: 1, low: 1000000, likely: 2000000, high: 3000000 }, { year: 2, low: 1500000, likely: 2400000, high: 3500000 }, { year: 3, low: 2000000, likely: 3000000, high: 4000000 }];
const value = (yearly) => ({ amount: 2400000, currency: 'USD', status: 'calculated', verb: 'REDUCE COST', story: 'A year, mostly from Delay payouts.', yearly, factors: [{ name: 'Delay payouts', share: 0.62, formula: '' }, { name: 'Seat fill', share: 0.38, formula: '' }] });
const args = (yearly) => ({ businessName: 'Acme', useCases: [uc('N01-U01', 'Forecast demand'), uc('N01-U02', 'Price by store')], values: { 'N01-U01': value(yearly) }, summary: ['Acme sells goods.'], foundations: [], language: 'English', date: '2026-12-05' });
const textOf = (h) => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const slidesOf = async (a) => {
  const zip = await JSZip.loadAsync(await buildAgentPptx(a));
  const xs = await Promise.all(Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).map((f) => zip.file(f).async('string')));
  return xs.map((x) => ({ x, text: [...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ') }));
};
const ID = /AI01-UC0\d/g;
const pdfCards = (a) => agentPdfPages(a).filter((p) => p.kind === 'cards').map((p) => ({ ...p, text: textOf(p.svg) }));
const pptxCards = async (a) => (await slidesOf(a)).filter((s) => /AI01-UC0\d · /.test(s.text));
const cardOf = (cards, id) => cards.find((c) => c.text.includes(`${id} · `));

test('REQ-593g: the PDF has one page per use case with the id in its title, and the PPTX one slide per use case', async () => {
  const pages = pdfCards(args(YEARLY));
  assert.equal(pages.length, 2);
  for (const p of pages) assert.equal(new Set(p.text.match(ID)).size, 1, 'one use case on the page');
  const slides = await pptxCards(args(YEARLY));
  assert.equal(slides.length, 2);
  for (const s of slides) assert.equal(new Set(s.text.match(ID)).size, 1, 'one use case on the slide');
  assert.equal(new Set((await slidesOf(args(YEARLY))).filter((s) => !/AI01-UC0\d · /.test(s.text)).flatMap((s) => (s.text.match(/AI01-UC0\d · /g) || []))).size, 0, 'no other slide carries a use case title');
});

test('REQ-593g-2: the valued use case page shows the Low, Likely, High projection and its slide shows the projection chart; planted: no projection means neither', async () => {
  const pdf = cardOf(pdfCards(args(YEARLY)), 'AI01-UC01');
  assert.match(pdf.text, /Projection/);
  for (const w of ['Low', 'Likely', 'High']) assert.ok(pdf.text.includes(w), w);
  const slide = (await pptxCards(args(YEARLY))).find((s) => s.text.includes('AI01-UC01 · '));
  assert.match(slide.x, /graphicFrame/, 'the projection chart is on the slide');
  assert.match(slide.x, /Year 1|Y1|1/);
  const bare = args([]);
  assert.doesNotMatch(cardOf(pdfCards(bare), 'AI01-UC01').text, /Projection/);
  assert.doesNotMatch((await pptxCards(bare)).find((s) => s.text.includes('AI01-UC01 · ')).x, /graphicFrame/);
  assert.doesNotMatch((await pptxCards(args(YEARLY))).find((s) => s.text.includes('AI01-UC02 · ')).x, /graphicFrame/, 'an unvalued use case has no chart');
});

test('REQ-593f: both documents label Problem/Opportunity, Solution, Benefits on each use case, show the business value disclaimer, and the PPTX carries the use case details', async () => {
  const a = args(YEARLY);
  const pdf = cardOf(pdfCards(a), 'AI01-UC01').text;
  const slide = (await pptxCards(a)).find((s) => s.text.includes('AI01-UC01 · ')).text;
  for (const label of ['Problem/Opportunity', 'Solution', 'Benefits']) { assert.ok(pdf.includes(label), `pdf ${label}`); assert.ok(slide.includes(label), `pptx ${label}`); }
  assert.ok(slide.includes('Forecast demand'), 'the PPTX use case slide is the use case details slide');
  const head = disclaimer.full.slice(0, 40);
  const pdfDisc = textOf(agentPdfPages(a).find((p) => p.kind === 'disclaimer').svg);
  const pptxDisc = (await slidesOf(a)).find((s) => s.text.includes(head));
  assert.ok(pdfDisc.includes(head), 'the PDF disclaimer page carries the value disclaimer');
  assert.ok(pptxDisc, 'a PPTX slide carries the value disclaimer');
  assert.ok(!pdfCards(a).some((c) => c.text.includes('Why:') || c.text.includes('Benefit:')), 'the old labels are gone');
});
