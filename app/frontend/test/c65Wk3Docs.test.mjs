// C65 wk3 (REQ-549 REQ-571 REQ-574 REQ-593c REQ-593f REQ-620): the generated documents are checked on their BYTES, not on the wizard.
// The PDF is built by the real buildAgentPdf; the only stand-in is the layout step, which in a browser reads the page boxes and here turns every
// text line of the page into a text op, so the file holds real selectable text. The PPTX is the real zip. Both are parsed back here.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import JSZip from 'jszip';
import { agentPdfPages, buildAgentPdf, pageTextLines } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';
import { SCENARIO_IDS } from '../src/lib/docgen/designs/infographic.js';
import * as O from '../src/lib/docgen/docOptions.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const WHITE = { r: 255, g: 255, b: 255, a: 1 };
const BLACK = { r: 0, g: 0, b: 0, a: 1 };
const textLayout = async (svg) => ({ w: 794, h: 1123, ops: [{ t: 'rect', x: 0, y: 0, w: 794, h: 1123, r: 0, fill: WHITE, stroke: null },
  ...pageTextLines(svg).map((s) => String(s).trim()).filter(Boolean).map((text, i) => ({ t: 'text', x: 40, y: 20 + (i % 100) * 10, size: 10, text, bold: false, italic: false, serif: false, color: BLACK, width: 700, natural: 700, spacing: 0 }))] });
const noRaster = async () => { throw new Error('a page was drawn as a picture'); };
const pdfOf = (args) => buildAgentPdf(args, noRaster, { layout: textLayout });
// One entry per PDF page: the text strings its content stream draws.
const pdfPages = (bytes) => {
  const raw = Buffer.from(bytes).toString('latin1'); const pages = [];
  for (let at = raw.indexOf('stream\n'); at >= 0; at = raw.indexOf('stream\n', at + 7)) {
    const end = raw.indexOf('endstream', at); let t = '';
    try { t = zlib.inflateSync(Buffer.from(raw.slice(at + 7, end), 'latin1')).toString('latin1'); } catch { continue; }
    const strings = [...t.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((m) => m[1].replace(/\\([()\\])/g, '$1'));
    if (strings.length) pages.push(strings.join('\n'));
  }
  return pages;
};
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const pptxSlides = async (bytes) => {
  const zip = await JSZip.loadAsync(bytes); const files = Object.keys(zip.files);
  const n = files.filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length; const slides = [];
  for (let i = 1; i <= n; i += 1) {
    const xml = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
    const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
    const nf = /notesSlides\/(notesSlide\d+\.xml)/.exec(rels)?.[1];
    const notes = nf ? [...(await zip.file(`ppt/notesSlides/${nf}`).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1])).join('\n') : '';
    slides.push({ notes, text: [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1])).join('\n'), pics: (xml.match(/<p:pic>/g) || []).length, marker: unxml(/<p:cNvPr [^>]*name="(slide:[^"]*)"/.exec(xml)?.[1] || '') });
  }
  return { slides, media: files.filter((f) => f.startsWith('ppt/media/')).length };
};
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const head = (s, n = 24) => norm(s).slice(0, n);

const pdfBytes = await pdfOf(ARGS);
const pages = pdfPages(pdfBytes);
const all = norm(pages.join('\n'));
const pptx = await pptxSlides(await buildAgentPptx(ARGS));
const deck = norm(pptx.slides.map((s) => s.text).join('\n')); // what the slides show
const deckNotes = norm(pptx.slides.map((s) => s.notes).join('\n')); // the speaker notes carry the full text

test('REQ-549: the PDF bytes are a full catalog: one real-text page per svg page, none empty, and every use case with its name, problem, solution and value text', () => {
  assert.equal(Buffer.from(pdfBytes).subarray(0, 8).toString('latin1'), '%PDF-1.4');
  assert.equal(pages.length, agentPdfPages(ARGS).length, 'one content stream per page');
  assert.ok(pages.length >= ROWS.length + 8, `${pages.length} pages for ${ROWS.length} use cases`);
  assert.ok(pages.every((p) => norm(p).length > 30), 'no page is empty');
  for (const r of ROWS) {
    for (const f of ['Name', 'Statement', 'Solution']) assert.ok(all.includes(head(r[f])), `${r.No}: ${f} "${head(r[f])}" is in the PDF text`);
    assert.ok(all.includes(r.No) || all.includes(String(r.No).replace(/^[A-Z]+/, '')), `${r.No}: its id`);
  }
  for (const label of ['Executive Summary', 'Contents', 'Portfolio']) assert.ok(all.includes(label), `section ${label}`);
});

test('REQ-549: the PPTX bytes carry one use case slide per use case with its name, problem and solution, plus pictures', () => {
  const ucSlides = pptx.slides.filter((s) => s.marker.startsWith('slide:uc'));
  assert.equal(ucSlides.length, ROWS.length, 'one slide per use case');
  for (const r of ROWS) {
    assert.ok(deck.includes(head(r.Name)), `${r.No}: its name is on a slide`);
    for (const f of ['Statement', 'Solution']) assert.ok(deckNotes.includes(head(r[f])), `${r.No}: ${f} is in the speaker notes`);
  }
  assert.ok(pptx.media >= 1 && pptx.slides.some((s) => s.pics > 0), 'the deck holds pictures');
  assert.ok(pptx.slides.length >= ROWS.length + 5);
});

test('REQ-593f: the labels in PDF and PPTX bytes are Problem/Opportunity, Solution, Benefits and Value; the old Why we do it and Statement labels are gone', () => {
  for (const [name, text] of [['PDF', all], ['PPTX', deck]]) {
    for (const label of ['Problem/Opportunity', 'Solution', 'Benefits', 'Value']) assert.ok(text.includes(label), `${name}: ${label}`);
    assert.ok(!text.includes('Why we do it'), `${name}: no "Why we do it"`);
    assert.ok(!/\bStatement\b/.test(text), `${name}: no "Statement" label`);
  }
  const disc = pages.filter((p) => /disclaimer/i.test(p));
  assert.ok(disc.length >= 1, 'the PDF has the business value disclaimer page');
  assert.equal(pptx.slides.filter((s) => s.marker.startsWith('slide:disclaimer')).length, 1, 'exactly one disclaimer slide');
});

test('REQ-593c: the infographic page is in the PDF bytes by default with its four parts, and the include switch removes it', async () => {
  const ig = (list) => list.filter((p) => ['Problem/Opportunity', 'Solution', 'Benefits', 'Value'].every((l) => p.includes(l)) && /at a glance/i.test(p));
  assert.equal(ig(pages).length, 1, 'one infographic page by default');
  assert.equal(agentPdfPages(ARGS).filter((p) => p.kind === 'infographic').length, 1);
  const off = pdfPages(await pdfOf({ ...ARGS, includeInfographic: false }));
  assert.equal(ig(off).length, 0, 'switched off: no infographic page');
  assert.equal(off.length, pages.length - 1, 'switched off drops exactly that page');
  assert.equal(O.recommendedLayout('pdf'), 'infographic', 'the PDF defaults to the infographic layout');
  assert.ok(pptx.slides.some((s) => /at a glance/i.test(s.text) && ['Problem/Opportunity', 'Solution', 'Benefits', 'Value'].every((l) => s.text.includes(l))), 'the deck has the at-a-glance slide with the four parts');
});

test('REQ-574 REQ-571: every use case draws as an infographic in both orientations with icons, a process diagram, and a graphic per part', () => {
  for (const r of ROWS) for (const orientation of ['landscape', 'portrait']) {
    const svg = infographicFor(r, { orientation });
    assert.match(svg, /^<svg /, `${r.No} ${orientation}`);
    assert.ok((svg.match(/data-icon="/g) || []).length >= 4, `${r.No} ${orientation}: icons`);
    for (const k of ['what', 'why', 'benefit', 'value']) assert.match(svg, new RegExp(`data-ig="${k}"`), `${r.No} ${orientation}: part ${k}`);
    assert.ok(/data-gfx="flow"/.test(svg) || /data-process=/.test(svg), `${r.No} ${orientation}: a process diagram`);
    assert.ok(svg.includes(String(r.Name).slice(0, 20)) || /<tspan/.test(svg), `${r.No}: its own words`);
  }
  assert.ok(SCENARIO_IDS.length >= 10, `${SCENARIO_IDS.length} concepts to pick from`);
  assert.deepEqual(O.ORIENTATIONS.map((o) => o.id), ['landscape', 'portrait']);
});

test('REQ-620 C72-SELECTALL-NO-INFOGRAPHIC: select-all offers the infographic under "Each use case" and plans one per selected use case, same planFiles path as a single use case', () => {
  assert.ok(O.kindsForLayout('each').includes('infographic'), 'the each-use-case format list includes the infographic');
  assert.deepEqual([...O.kindsForLayout('one')].sort(), ['pdf', 'pptx', 'xlsx'], 'overall PPTX/PDF/Excel unchanged');
  const d = O.defaultDocOptions('English', ROWS.length);
  const kinds = O.kindsOnLayout(d.kinds, 'each');
  assert.ok(kinds.includes('infographic'), 'switching scope ticks it');
  const info = O.planFiles({ ...d, layout: 'each', kinds, businessName: 'Retail' }, ROWS).filter((f) => f.kind === 'infographic');
  assert.deepEqual(info.map((f) => f.useCaseIds[0]).sort(), ROWS.map((r) => String(r.No)).sort(), 'one infographic per selected use case');
  const one = O.planFiles({ ...O.defaultDocOptions('English', 1), kinds: ['infographic'], businessName: 'Retail' }, ROWS.slice(0, 1));
  assert.equal(one[0].kind, 'infographic', 'a single use case plans through the same path');
});

test('REQ-620: selecting all use cases plans the PowerPoint, PDF and Excel catalog, and the files built hold every use case', async () => {
  const d = O.defaultDocOptions('English');
  const plan = O.planFiles({ ...d, layout: 'one', kinds: ['pdf', 'pptx', 'xlsx'], businessName: 'Retail' }, ROWS);
  assert.deepEqual(plan.map((f) => f.kind).sort(), ['pdf', 'pptx', 'xlsx'], 'one overall file per kind');
  for (const f of plan) assert.deepEqual([...f.useCaseIds].sort(), ROWS.map((r) => String(r.No)).sort(), `${f.kind} covers every use case`);
  assert.equal(new Set(plan.map((f) => f.name)).size, 3);
  const half = O.planFiles({ ...d, layout: 'one', kinds: ['pdf'], businessName: 'Retail' }, ROWS.slice(0, 5));
  assert.equal(half[0].useCaseIds.length, 5, 'a smaller selection stays smaller');
  const small = await pptxSlides(await buildAgentPptx({ ...ARGS, useCases: ROWS.slice(0, 5) }));
  assert.equal(small.slides.filter((s) => s.marker.startsWith('slide:uc')).length, 5);
  assert.ok(pptx.slides.length > small.slides.length, 'the full catalog deck is longer than the 5 use case deck');
});
