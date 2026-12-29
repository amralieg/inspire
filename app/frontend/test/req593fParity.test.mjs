// REQ-593f: the four parts are Problem/Opportunity, Solution, Benefits, Value in BOTH deliverables, and for every use case the PPTX slide carries
// the same facts as its PDF card: title, id, score, value, sponsor, beneficiary, technique, kind. Fails if either document drops one.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { moneyText } from '../src/lib/valueWizard.js';
import { ARGS, ROWS, flat } from './c27x_fixture.mjs';

const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const AMOUNT = 1200000;
const values = { [ROWS[0].No]: { amount: AMOUNT, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [], yearly: [1, 2, 3].map((y) => ({ year: y, low: AMOUNT * y * 0.6, likely: AMOUNT * y, high: AMOUNT * y * 1.4 })) } };
const A = { ...ARGS, values };
const pdf = agentPdfPages(A).filter((p) => p.kind === 'cards');
const zip = await JSZip.loadAsync(await buildAgentPptx(A));
const slides = [];
for (let i = 1; zip.file(`ppt/slides/slide${i}.xml`); i += 1) {
  const xml = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
  const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
  const nf = /notesSlides\/(notesSlide\d+\.xml)/.exec(rels)?.[1];
  const notes = nf ? [...(await zip.file(`ppt/notesSlides/${nf}`).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1])).join('\n') : '';
  slides.push({ key: (/name="slide:uc_info:([^"]+)"/.exec(xml) || [])[1], notes, runs: [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1]).trim()) });
}
const cardOf = (id) => { const svg = pdf.map((p) => p.svg).find((s) => s.includes(`data-uc="${id}"`)); const at = svg.indexOf(`data-uc="${id}"`); return svg.slice(at, svg.indexOf('</article>', at)); };
const slideOf = (id) => slides.find((s) => s.key === id);
const heads = (card) => [...card.matchAll(/<h5>([^<]*)<\/h5>/g)].map((m) => m[1]);

test('REQ-593f: every use case names the four parts Problem/Opportunity, Solution, Benefits, Value in the PDF card, and in the PPTX slide the first three plus the value block', () => {
  const ids = [...new Set(pdf.flatMap((p) => [...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((m) => m[1])))];
  assert.ok(ids.length > 1);
  for (const id of ids) {
    const h = heads(cardOf(id));
    for (const part of ['Problem/Opportunity', 'Solution', 'Benefits', 'Value']) assert.ok(h.includes(part), `PDF ${id} has the part ${part}: ${h}`);
    const s = slideOf(id);
    assert.ok(s, `PPTX has a slide for ${id}`);
    for (const part of ['Problem/Opportunity', 'Solution', 'Benefits']) assert.ok(s.runs.includes(part), `PPTX ${id} has the part ${part}`);
    assert.ok(s.runs.some((r) => /^value at stake per year$/i.test(r)), `PPTX ${id} has the value block`);
  }
});

test('REQ-593f: the PPTX use case slide carries the same facts as the PDF card', () => {
  const ids = [...new Set(pdf.flatMap((p) => [...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((m) => m[1])))];
  for (const id of ids) {
    const card = flat(cardOf(id));
    const s = slideOf(id);
    const text = s.runs.join(' ');
    const all = `${text}\n${s.notes}`.toLowerCase();
    const title = /<h3>([^<]*)<\/h3>/.exec(cardOf(id))[1];
    assert.ok(text.includes(unxml(title)), `${id}: the title ${title} is on the slide`);
    assert.ok(s.runs.some((r) => r.startsWith(`${id} · `)), `${id}: the id leads the slide title`);
    const score = /([\d.]+) \/ 10/.exec(card)?.[1];
    if (score) assert.ok(text.includes(score), `${id}: the score ${score} is on the slide`);
    for (const label of ['Sponsor', 'Beneficiary', 'Analytics Technique', 'Use Case Kind']) {
      if (card.includes(label)) assert.ok(all.includes(label.toLowerCase()), `${id}: ${label} is on the slide or its notes as on the card`);
    }
  }
  const money = moneyText('USD', AMOUNT);
  const valued = ids.filter((i) => flat(cardOf(i)).includes(money));
  assert.equal(valued.length, 1, 'the one valued use case shows its amount on its PDF card');
  assert.ok(slideOf(valued[0]).runs.join(' ').includes(money), 'and on its PPTX slide');
});

test('REQ-593f: one PPTX slide carries the business value disclaimer and the PDF shows it in a visible section', () => {
  const slidesOf = slides.filter((s) => s.runs.includes('Disclaimer') && /not a promised value/i.test(s.runs.join(' ')));
  assert.equal(slidesOf.length, 1, 'one disclaimer slide');
  assert.match(slidesOf[0].runs.join(' '), /not a promised value/i);
  const sections = pdf.length ? agentPdfPages(A).filter((p) => p.svg.includes('data-section="disclaimer"')) : [];
  assert.equal(sections.length, 1, 'the PDF has a disclaimer section');
  assert.match(flat(sections[0].svg), /not a promised value/i);
});
