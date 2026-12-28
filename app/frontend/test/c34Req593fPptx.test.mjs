// C34 (REQ-593f): the PPTX is aligned with the PDF: the four info labels, one business-value disclaimer slide, one details slide per use case,
// and the same sections in the same order. Fixture and slide reader are those of c25AgentPptx.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { agentPdfPages, clipText } from '../src/lib/docgen/agentPdf.js';
import { renderInfographic } from '../src/lib/docgen/designs/infographic.js';
import disclaimer from '../../backend/lib/valueDisclaimer.json' with { type: 'json' };

import { moneyText } from '../src/lib/valueWizard.js';
import { displayId } from '../../shared/useCaseId.mjs';
// The same 2-domain fixture as c25AgentPdf.test.mjs.
const full = (id, domain, sub, name, extra = {}) => ({
  No: id, Name: name, usecase: name, 'Business Domain': domain, Subdomain: sub, type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${name.toLowerCase()} early enough. A second sentence explains more.`,
  Solution: `A model scores ${name.toLowerCase()} every day from the order history.`,
  'Business Value': `Planners act a week sooner on ${name.toLowerCase()}.`,
  Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer', 'Business Priority Alignment': 'Increase Revenue',
  'Strategic Goals Alignment': 'Reduce Cost, Increase Revenue', 'Tables Involved': 'main.s.orders, main.s.customers',
  Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 8.7, elite_score: 8.1, bob_score: 8.4, Priority: 8.9, Value: 4.5, Feasibility: 4.2,
  data_filters: [{ column: 'region', text: 'north' }], use_case_kind: 'forecast', kind_label: 'Forecast', kind_family_label: 'Predict',
  key_measure_note: 'Units sold per day', serving_summary: 'A daily forecast per product', method_summary: 'Exponential smoothing per series',
  value_source: 'Less waste', value_estimate_text: 'About 2% less waste',
  KPIs: [{ name: 'Waste rate', direction: 'decrease', unit: '%' }], 'Expected Key Results': [{ statement: 'Waste down 2 points in a quarter' }],
  'Measures of Success': ['Forecast error under 15%'], 'Financial Benefits': ['Lower write-offs'], 'Non-Financial Benefits': ['Calmer mornings'],
  Foundations: ['F1'], notebook_path: `/Workspace/out/${id}.ipynb`, ...extra,
});
const UCS = [
  full('N01-U01', 'Sales', 'Demand', 'Forecast product demand', { elite_status: 'ELITE', best_of_best: 'Y', best_of_best_rank: 1, best_of_best_score: 9.1 }),
  full('N01-U02', 'Sales', 'Pricing', 'Price elasticity by store', { 'Inspire Score': 7.9 }),
  full('N02-U01', 'Operations', 'Stock', 'Spot late suppliers', { 'Inspire Score': 8.2 }),
  full('N02-U02', 'Operations', 'Stock', 'Cover a quiet domain', { 'Inspire Score': 5.1, elite_status: 'DOMAIN_COVERAGE_PICK', coverage_pick_reason: 'no use case above the bar' }),
];
const Y = (n) => [1, 2, 3].map((k) => ({ year: k, low: n * k * 0.6, likely: n * k, high: n * k * 1.4 })); // REQ-593g: the three-year projection
const VALUES = {
  'N01-U01': { amount: 1200000, yearly: Y(1200000), currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [{ name: 'Waste', share: 0.7 }, { name: 'Labour', share: 0.3 }] },
  'N01-U02': { amount: 300000, yearly: Y(300000), currency: 'USD', status: 'estimated', verb: 'GROW REVENUE', story: '', factors: [] },
  'N02-U01': { amount: 450000, yearly: Y(450000), currency: 'USD', status: 'estimated', verb: 'AVOID RISK', story: '', factors: [] },
};
const FOUNDATIONS = [{ id: 'F1', name: 'Orders and customers', tables: ['main.s.orders', 'main.s.customers'], use_case_count: 3,
  joins: [{ left: 'main.s.orders.customer_id', right: 'main.s.customers.id' }], use_cases: ['N01-U01', 'N01-U02', 'N02-U01'] }];
const SUMMARY = ['Acme runs stores where margins move daily.', 'Forecasting and pricing are the first moves.'];
const ARGS = { businessName: 'Acme', useCases: UCS, values: VALUES, summary: SUMMARY, foundations: FOUNDATIONS, language: 'English', date: '2026-11-26' };

const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
// Each slide of the produced file in order: its marker (the name of its first shape, slide:<kind>[:<key>]), every shape name and every text run.
async function slidesOf(bytes) {
  const zip = await JSZip.loadAsync(bytes);
  const n = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length;
  const out = [];
  for (let i = 1; i <= n; i += 1) {
    const xml = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
    const names = [...xml.matchAll(/<p:cNvPr [^>]*name="([^"]*)"/g)].map((x) => unxml(x[1]));
    const runs = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1]));
    const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
    const nf = /notesSlides\/(notesSlide\d+\.xml)/.exec(rels)?.[1];
    const notes = nf ? [...(await zip.file(`ppt/notesSlides/${nf}`).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1])).join('\n') : '';
    const marker = names.find((x) => x.startsWith('slide:')) || '';
    const [, kind = '', key = ''] = marker.split(':');
    out.push({ kind, key, names, runs, notes, text: runs.join('\n') });
  }
  return out;
}

const bytes = await buildAgentPptx(ARGS);
const slides = await slidesOf(bytes);
const norm = (s) => s.replace(/\s+/g, ' ').trim();

test('(a) the info parts are Problem/Opportunity, Solution, Benefits: no "Why we do it", no part titled "What"', () => {
  const info = slides.filter((s) => s.kind === 'uc_info');
  assert.ok(info.length >= UCS.length - 1, 'the infographic slides exist');
  for (const s of slides) assert.ok(!s.text.includes('Why we do it'), `slide ${s.kind}:${s.key} still says "Why we do it"`);
  for (const s of info) {
    assert.ok(!s.runs.some((r) => r.trim() === 'What'), `${s.key}: a part is still titled "What"`);
    for (const label of ['Problem/Opportunity', 'Solution', 'Benefits']) assert.ok(s.runs.some((r) => r.trim() === label), `${s.key}: label ${label}`);
  }
});

test('(b) RC2-W4-04: the business value sentence is on exactly ONE slide, the one disclaimer slide (DOC-02, T-593-F-02)', () => {
  const at = slides.map((s, i) => (norm(s.runs.join(' ')).includes(norm(disclaimer.full)) ? i : -1)).filter((i) => i >= 0);
  assert.equal(at.length, 1, `the disclaimer text is on ${at.length} slides`);
  assert.equal(slides[at[0]].kind, 'disclaimer', 'it is the disclaimer slide');
  assert.equal(slides.filter((s) => /disclaimer/.test(s.kind)).length, 1, 'exactly one disclaimer slide');
});

test('(c) every use case has its details slide, with the PDF card fields, in the PDF order (domain order, then rank)', () => {
  const pdfIds = agentPdfPages(ARGS).filter((p) => p.kind === 'cards').flatMap((p) => [...p.svg.matchAll(/data-uc="([^"]+)"/g)].map((q) => q[1]));
  const details = slides.filter((s) => s.kind === 'uc_info');
  assert.deepEqual([...new Set(details.map((s) => s.key))], [...new Set(pdfIds)], 'one details slide per use case in the PDF card order');
  const first = details.find((s) => s.key === 'AI01-UC01').notes;
  for (const f of ['Sponsor', 'Beneficiary', 'Analytics Technique']) assert.ok(first.includes(f), `the details slide has ${f}`);
  const info = slides.find((s) => s.kind === 'uc_info' && s.key === 'AI01-UC01').text;
  for (const f of ['Problem/Opportunity', 'Solution', 'Benefits']) assert.ok(info.includes(f), `the use case slide has ${f}`);
  for (const s of slides) assert.ok(!/\b(Statement|Business Value)\b/.test(s.text), `${s.kind}:${s.key}: an old card label is left`);
  for (const uc of UCS) assert.ok(slides.some((s) => s.kind === 'uc_info' && s.text.includes(displayId(uc.No))), `${uc.No} is on its use case slide`);
});

test('(d) the PPTX sections come in the PDF order', () => {
  const PDF_OF = { summary: 'exec', top_index: 'portfolio', uc_info: 'cards', uc_card: 'cards', uc_detail: 'cards', uc_story: 'story', value_disclaimer: 'value', glossary: 'methodology', domains_list: 'domainslist' };
  const first = (kinds) => kinds.filter((k, i) => kinds.indexOf(k) === i);
  const pdf = first(agentPdfPages(ARGS).map((p) => p.kind));
  const pptx = first(slides.map((s) => PDF_OF[s.kind] || s.kind));
  assert.deepEqual(pptx, pdf);
});

// REQ-593g (decided FIELDS A, STORY A): one slide per use case, the UC id in its title, the PDF page's fields, the value chart and the projection.
const ucOf = (id) => slides.filter((s) => ['uc_info', 'uc_card', 'uc_detail', 'uc_story'].includes(s.kind) && s.key === id);
test('(p1) exactly one use case slide per use case, its title starts with the UC id', () => {
  for (const uc of UCS) {
    const mine = ucOf(displayId(uc.No));
    assert.equal(mine.length, 1, `${uc.No} has ${mine.length} slides`);
    assert.ok(mine[0].runs.some((r) => r.startsWith(`${displayId(uc.No)} · `)), `${uc.No}: title starts with its id`);
  }
});
test('(p2) the slide has the three parts, the facts and the value box; no old labels', () => {
  const t = ucOf('AI01-UC01')[0].text + ucOf('AI01-UC01')[0].notes; // DOC-02: the facts and the basis are in the speaker notes (60 words a slide)
  for (const f of ['Problem/Opportunity', 'Solution', 'Benefits', 'Beneficiary', 'Analytics Technique', 'Use Case Kind', 'Value at stake per year', 'Basis']) assert.ok(t.toLowerCase().includes(f.toLowerCase()), `has ${f}`);
  for (const f of ['What you get', 'KPIs', 'Expected Key Results', 'Value estimate', 'Measures of Success', 'Financial Benefits', 'Non-Financial Benefits']) assert.ok(!ucOf('AI01-UC01')[0].text.includes(f), `no old label ${f}`);
});
test('(p3) a valued use case has the value chart and the projection, an unvalued one has neither', () => {
  for (const uc of UCS) {
    const s = ucOf(displayId(uc.No))[0]; const valued = Boolean(VALUES[uc.No]);
    const proj = ['Year 1', 'Year 2', 'Year 3', 'Low', 'Likely', 'High'].every((w) => s.notes.includes(w)); // DOC-02: the projection table is in the speaker notes; the slide keeps the chart
    assert.equal(proj, valued, `${uc.No} projection ${valued ? 'present' : 'absent'}`);
    assert.equal(s.names.some((n) => /^slide:/.test(n)) && s.names.some((n) => /^bar-label:/.test(n)), valued, `${uc.No} value chart`);
  }
});
test('(p3b) the Value by year bars print the currency and the K/M/B unit of the use case amount, like the projection table', async () => {
  const zip = await JSZip.loadAsync(bytes);
  const UNIT = { 300000: ['$', 'K'], 450000: ['$', 'M'], 1200000: ['$', 'M'] }; // the year 3 peak is 3x the amount: 900K, 1.35M, 3.6M
  for (const uc of UCS.filter((u) => VALUES[u.No])) {
    const i = slides.indexOf(ucOf(displayId(uc.No))[0]) + 1;
    const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
    const chart = /Target="(?:\.\.)?\/(?:ppt\/)?charts\/(chart\d+\.xml)"/.exec(rels)?.[1];
    assert.ok(chart, `${uc.No} links a chart`);
    const xml = await zip.file(`ppt/charts/${chart}`).async('string');
    const fmt = unxml([...xml.matchAll(/<c:dLbls>[\s\S]*?<c:numFmt formatCode="([^"]*)"/g)].map((x) => x[1]).join(' '));
    const [cur, unit] = UNIT[VALUES[uc.No].amount];
    assert.ok(fmt.includes(cur), `${uc.No} bar labels carry ${cur}: ${fmt}`);
    assert.ok(fmt.includes(unit), `${uc.No} bar labels carry ${unit}: ${fmt}`);
  }
});
test('(p4) no uc_story and no uc_detail slide', () => {
  assert.ok(!slides.some((s) => s.kind === 'uc_story' || s.kind === 'uc_detail'));
});

test('(e) RC2-W4-07: strategy prose never says Genie Code', async () => {
  const { purposeParas } = await import('../src/lib/docgen/storyParts.js');
  const { buildAgentModel } = await import('../src/lib/docgen/agentModel.js');
  const txt = purposeParas(buildAgentModel(ARGS)).join(' ');
  assert.doesNotMatch(txt, /Genie Code/i);
  assert.match(txt, /Databricks AI/);
  const { AGENT_EN, LOCALES } = await import('../src/lib/docgen/agentModel.js');
  for (const [k, v] of [...Object.entries(AGENT_EN), ...Object.entries(LOCALES)]) assert.doesNotMatch(String(v), /Genie Code/i, k);
});
test('(f) RC2-W4-04: the deck ends with the At a glance infographic before the closing slide, like the PDF', () => {
  assert.equal(slides.at(-1).kind, 'closing');
  assert.equal(slides.at(-2).kind, 'infographic');
  assert.deepEqual(slides.slice(-3).map((s) => s.kind), ['disclaimer', 'infographic', 'closing']);
});
test('(h) L8g/DOC-02: the disclaimer slide holds whole lines in at most 60 words, and its speaker notes carry every line', async () => {
  const { buildAgentModel } = await import('../src/lib/docgen/agentModel.js');
  const m = buildAgentModel(ARGS);
  const [d] = slides.filter((x) => x.kind === 'disclaimer');
  const onSlide = m.disclaimer.filter((t) => norm(d.runs.join(' ')).includes(norm(t)));
  assert.ok(onSlide.length >= 2 && onSlide.includes(m.T('value_disclaimer')), 'whole lines, the value sentence among them');
  assert.ok(d.runs.join(' ').split(/\s+/).filter(Boolean).length <= 60, 'at most 60 words');
  const zip = await JSZip.loadAsync(bytes); let notes = '';
  for (const f of Object.keys(zip.files).filter((x) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x))) notes += `\n${[...(await zip.file(f).async('string')).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1])).join(' ')}`;
  for (const t of m.disclaimer) assert.ok(norm(notes).includes(norm(t)), `notes carry: ${t.slice(0, 40)}`);
});
test('(g) RC2-W4-05: the value story keeps its decimal amount ($1.2M a year), as the tile prints it', async () => {
  const v = { ...VALUES, 'N01-U01': { ...VALUES['N01-U01'], story: '$1.2M a year, mostly from Waste (70%).' } };
  const sl = await slidesOf(await buildAgentPptx({ ...ARGS, values: v }));
  const t = sl.find((s) => s.kind === 'uc_info' && s.key === 'AI01-UC01').text;
  assert.match(sl.find((s) => s.kind === 'uc_info' && s.key === 'AI01-UC01').notes, /Value story: \$1\.2M a year, mostly from Waste/);
  assert.doesNotMatch(sl.find((s) => s.kind === 'uc_info' && s.key === 'AI01-UC01').notes, /\n2M a year/);
});
test('(h) RC2-W4-05: bar labels are text boxes, one line each', async () => {
  const amount = 108933.33; // year 3 reads $327K (three digits, REQ-544 C47-CUJ-B-BUG-10)
  const Y2 = [1, 2, 3].map((k) => ({ year: k, low: amount * k, likely: amount * k, high: amount * k }));
  const b = await buildAgentPptx({ ...ARGS, values: { 'N01-U01': { ...VALUES['N01-U01'], amount, yearly: Y2 } } });
  const sl = await slidesOf(b); const zip = await JSZip.loadAsync(b);
  const i = sl.findIndex((x) => x.kind === 'uc_info' && x.key === 'AI01-UC01') + 1;
  const rels = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async('string');
  const xml = await zip.file(`ppt/charts/${/charts\/(chart\d+\.xml)/.exec(rels)[1]}`).async('string');
  const labels = sl[i - 1].names.filter((n) => n.startsWith('bar-label:'));
  assert.deepEqual(labels.map((n) => n.slice(10)), ['$109K', '$218K', '$327K'], 'one label per bar, the table text');
  assert.doesNotMatch(xml, /<c:showVal val="1"/, 'the chart itself prints no wrapping labels');
  const sx = await zip.file(`ppt/slides/slide${i}.xml`).async('string');
  for (const n of labels) { // each box is wide enough for its text at 14 pt bold: 0.14 in a character
    const cx = new RegExp(`name="${n.replace('$', '\\$')}"[\\s\\S]*?<a:ext cx="(\\d+)"`).exec(sx)[1];
    assert.ok(Number(cx) / 914400 >= (n.length - 10) * 0.14, `${n} box is ${(Number(cx) / 914400).toFixed(2)} in`);
  }
});

test('RC2-W4-10: the At a glance Value box reads "N of M use cases" and is the same text as in the PDF', () => {
  const s = slides.find((x) => x.kind === 'infographic');
  assert.ok(s, 'the At a glance slide');
  const hit = s.runs.find((r) => /\b\d+ of \d+ use cases\b/.test(r));
  assert.ok(hit, `an "N of M use cases" run in ${JSON.stringify(s.runs)}`);
  assert.ok(!s.runs.some((r) => /^\s*\d+\s*\/\s*\d+\s*$/.test(r)), 'no bare "N / M" run');
  const ig = agentPdfPages(ARGS).find((p) => p.kind === 'infographic');
  assert.ok(norm(ig.svg.replace(/<[^>]+>/g, ' ')).includes(norm(hit)), 'the PDF carries the same text');
});

// RC6-DOC-01: a long first sentence is cut at a clause that stands alone, never right after "on", "of", "to" ("...decision on.").
test('(q) the slide never ends a part on a dangling preposition; every business section is in the notes', async () => {
  const long = full('N09-U01', 'Sales', 'Demand', 'Rank accounts', { best_of_best: 'Y', best_of_best_rank: 1, best_of_best_score: 9.1, Solution: "This use case supports the Data Governance Officer's decision on which datasets to certify first across every domain." });
  const ss = await slidesOf(await buildAgentPptx({ ...ARGS, useCases: [long], values: {} }));
  const s = ss.find((x) => x.kind === 'uc_info' || x.kind === 'uc_card');
  const part = s.runs[s.runs.findIndex((r) => r.trim() === 'Solution') + 1];
  assert.ok(!/\b(on|of|to|in|for|the|a|by|with)\.$/i.test(part), `dangling end: ${part}`);
  for (const f of ['Sponsor', 'Beneficiary', 'KPIs', 'Expected Key Results', 'Measures of Success', 'Financial Benefits', 'Non-Financial Benefits', 'Strategic Goals Alignment', 'Best of Best']) assert.ok(s.notes.includes(f), `notes have ${f}`);
});

// RC11D-A1c-01 (T-593-D6-01): every slide of a 3-use-case deck holds at most 60 words, counted like the walk's doc.py (the words of every
// text shape); what does not fit goes to the speaker notes.
test('(w) A1c-01: no slide of a 3-use-case deck has more than 60 words', async () => {
  const three = await slidesOf(await buildAgentPptx({ ...ARGS, useCases: UCS.slice(0, 3) }));
  const over = three.map((s, i) => [i + 1, `${s.kind}:${s.key}`, s.runs.join(' ').split(/\s+/).filter(Boolean).length]).filter(([, , n]) => n > 60);
  assert.deepEqual(over, [], `slides over 60 words (n, kind, words): ${JSON.stringify(over)}`);
});

// C40 (T-593-D6-01): a long use case with three value drivers still holds at most 60 words.
test('(y) C40: a long valued use case slide holds at most 60 words', async () => {
  const long = full('N09-U01', 'Sales', 'Demand', 'Detect abnormal transaction patterns across every franchise', { Statement: 'Unusual spikes or drops in total price or quantity per franchise id may indicate fraud, error or leakage that nobody sees.', Solution: 'Unusual spikes or drops in total price or quantity per franchise id currently go undetected until they have already eroded revenue.', 'Business Value': 'The Franchise Operations Manager benefits by receiving a daily anomaly alert queue that surfaces fraud.' });
  const values = { 'N09-U01': { amount: 355600, yearly: Y(355600), currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: '', factors: [{ name: 'Analyst time saved on manual customer segmentation', share: 0.08 }, { name: 'Revenue lift from targeted campaigns', share: 0.08 }, { name: 'Retention gain from segment-specific outreach', share: 0.84 }] } };
  const ss = await slidesOf(await buildAgentPptx({ ...ARGS, useCases: [long], values, appUrl: 'https://x.app', sessionId: '42' }));
  const s = ss.find((x) => x.kind === 'uc_info' || x.kind === 'uc_card');
  const n = s.runs.join(' ').split(/\s+/).filter(Boolean).length;
  assert.ok(n <= 60, `${n} words`);
});

// C40 (T-593-D5-01): the "Top use cases" and "Use case index" slides cover at least half the slide, measured like the walk (the sum of every shape's area over the slide's).
test('(z) C40: the top use cases and the index slides cover at least half of the slide', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...ARGS, useCases: UCS.slice(0, 3) }));
  const ss = await slidesOf(await zip.generateAsync({ type: 'uint8array' }));
  const bad = [];
  for (const [i, s] of ss.entries()) {
    if (s.kind !== 'top_index' && s.kind !== 'index') continue;
    const xml = await zip.file(`ppt/slides/slide${i + 1}.xml`).async('string');
    const cov = [...xml.matchAll(/<a:ext cx="(\d+)" cy="(\d+)"\/>/g)].reduce((a, x) => a + Number(x[1]) * Number(x[2]), 0) / (12192000 * 6858000);
    if (cov < 0.5) bad.push([s.kind, Math.round(cov * 100) / 100]);
  }
  assert.deepEqual(bad, [], 'slides covering under half');
});

// C39 (T-593-D4-01): on a valued use case slide the "Open in" link does not sit over the chart (it printed over the "Year 3" label).
test('(x) C39: the "Open in" link is below the value chart, not over it', async () => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...ARGS, appUrl: 'https://x.app', sessionId: '42' }));
  let checked = 0;
  for (const f of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(f).async('string');
    const link = [...xml.matchAll(/<p:sp>.*?<\/p:sp>/gs)].map((x) => x[0]).find((x) => /<a:t>Open in /.test(x));
    const chart = /<p:graphicFrame>.*?<a:off x="(\d+)" y="(\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/s.exec(xml);
    if (!link || !chart) continue;
    const [, y] = /<a:off x="\d+" y="(\d+)"\/>/.exec(link) || [];
    checked += 1;
    assert.ok(Number(y) >= Number(chart[2]) + Number(chart[4]), `${f}: the link starts at ${y}, the chart ends at ${Number(chart[2]) + Number(chart[4])}`);
  }
  assert.ok(checked >= 1, 'a valued use case slide has the link and the chart');
});
test('REQ-593g-2: the use case slide draws the Year 1-3 projection as a chart and bar labels on the slide itself, not only in the speaker notes', async () => {
  const zip = await JSZip.loadAsync(bytes);
  for (const uc of UCS.filter((u) => VALUES[u.No])) {
    const s = ucOf(displayId(uc.No))[0];
    const rels = await zip.file(`ppt/slides/_rels/slide${slides.indexOf(s) + 1}.xml.rels`).async('string');
    const chart = /Target="(?:\.\.)?\/(?:ppt\/)?charts\/(chart\d+\.xml)"/.exec(rels)?.[1];
    assert.ok(chart, `${uc.No} links a chart`);
    const xml = await zip.file(`ppt/charts/${chart}`).async('string');
    const part = (tag) => [...(new RegExp(`<c:${tag}>[\\s\\S]*?</c:${tag}>`).exec(xml)?.[0] || '').matchAll(/<c:v>([^<]*)<\/c:v>/g)].map((x) => unxml(x[1]));
    assert.deepEqual(part('cat'), ['Year 1', 'Year 2', 'Year 3'], `${uc.No} chart years`);
    const bars = part('val').map(Number);
    assert.equal(bars.length, 3, `${uc.No} three bars`);
    assert.ok(Math.abs(bars[1] / bars[0] - 2) < 0.02 && Math.abs(bars[2] / bars[0] - 3) < 0.02, `${uc.No} bars follow the Likely projection 1x, 2x, 3x: ${bars}`);
    const labels = s.names.filter((n) => n.startsWith('bar-label:')).map((n) => n.slice('bar-label:'.length));
    assert.equal(labels.length, 3, `${uc.No} one bar label per year on the slide`);
    for (const l of labels) assert.ok(s.runs.includes(l), `${uc.No} the slide text shows ${l}`);
  }
});

// C178-UCPPT: the per-use-case slide never cuts a clause, keeps the three parts apart, tells the truth about value and keeps the year totals with the chart.
const LONGWORDS = 'Active bookings that reach the departure window without a ticket issued by the desk are lost to the airline every single week across all regions';
const ucSlide = async (uc, values) => {
  const zip = await JSZip.loadAsync(await buildAgentPptx({ ...ARGS, useCases: [uc], values, appUrl: 'https://x.app', sessionId: '42' }));
  const all = await Promise.all(Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).map(async (n) => zip.file(n).async('string')));
  const xml = all.find((x) => /name="slide:uc_(info|card)/.test(x));
  const runs = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => unxml(x[1]));
  return { xml, runs, text: runs.join('\n'), files: Object.keys(zip.files) };
};
const offsetOf = (xml, name) => { const m = new RegExp(`name="${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[\\s\\S]*?<a:off x="(-?\\d+)" y="(-?\\d+)"`).exec(xml); return m ? [Number(m[1]), Number(m[2])] : null; };
const ucA = (extra) => full('N30-U01', 'Sales', 'Demand', 'Rescue bookings likely to lapse', { Statement: `${LONGWORDS}.`, Solution: 'The Ticketing Desk Supervisor watches every booking and flags the ones at risk each morning.', 'Business Value': 'The Ticketing Desk Supervisor recovers lapsing bookings before they are lost.', ...extra });

test('(c178-a) a long statement that the 60-word slide cannot hold ends on a whole phrase, never on a word that needs what follows', async () => {
  const { runs } = await ucSlide(ucA(), VALUES);
  const i = runs.findIndex((r) => r === 'Problem/Opportunity');
  assert.ok(i >= 0);
  const shown = runs[i + 1].replace(/\.$/, '');
  assert.ok(LONGWORDS.startsWith(shown) && shown.split(' ').length >= 5, runs[i + 1]);
  assert.ok(!/\b(without|across|that|the|a|by|to|of|are|is|and|or|before|after|into|every|all)$/i.test(shown), `ends on a dangling word: ${runs[i + 1]}`);
  assert.ok(runs.join(' ').split(/\s+/).filter(Boolean).length <= 60);
});

test('(c178-b) Solution and Benefits show their own text, never the same words', async () => {
  const { runs } = await ucSlide(ucA(), VALUES);
  const sol = runs.findIndex((r) => r === 'Solution'); const ben = runs.findIndex((r) => r === 'Benefits');
  assert.ok(sol >= 0 && ben >= 0);
  assert.notEqual(runs[sol + 1], runs[ben + 1]);
  assert.ok(/watches|flags|every booking/.test(runs[sol + 1]) && /recovers|lost|lapsing/.test(runs[ben + 1]), `${runs[sol + 1]} | ${runs[ben + 1]}`);
});

test('(c178-c) a valued use case shows its value, year bars and totals beside the chart', async () => {
  const v = { 'N30-U01': { amount: 500000, yearly: Y(500000), currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: 'Rescued bookings add revenue every year.', factors: [{ name: 'Revenue uplift', share: 1 }] } };
  const { xml, text } = await ucSlide(ucA(), v);
  assert.ok(text.includes('$500K'));
  const lab = [...xml.matchAll(/name="(bar-label:[^"]*)"/g)].map((m) => m[1]);
  assert.equal(lab.length, 3);
  for (const n of lab) { const [, y] = offsetOf(xml, n); assert.ok(y > 2.2 * 914400, `a year total sits with the chart, not in the header (y=${y})`); }
});

test('(c178-d) a use case with no real value says so: no $0 year bars, no chart, no Below bar badge', async () => {
  const v = { 'N30-U01': { amount: 0.4, yearly: [1, 2, 3].map((k) => ({ year: k, low: 0, likely: 0, high: 0 })), currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: 'Rescued bookings add revenue.', factors: [{ name: 'Revenue uplift', share: 1 }] } };
  const { xml, text } = await ucSlide(ucA({ elite_status: 'FALLBACK_BELOW_BAR' }), v);
  assert.ok(!/bar-label:/.test(xml), 'no year totals');
  assert.ok(!text.includes('$0') && !text.includes('<$1'), text);
  assert.ok(!text.includes('Below bar'), 'no Below bar badge');
  assert.ok(text.includes('Value not calculated yet'));
});

const pdfCard = (uc, values) => agentPdfPages({ ...ARGS, useCases: [uc], values }).find((p) => p.kind === 'cards').svg;
const tilesOf = (svg) => [...svg.match(/<table class="stats chipsrow">[\s\S]*?<\/table>/)[0].matchAll(/<td><div class="v"[^>]*>([^<]*)<\/div><div class="l">([^<]*)<\/div><\/td>/g)].map((m) => m[2]);

test('(c178-e) the use case PDF page shows exactly three scores: go/inspire score, Feasibility and value', () => {
  const v = { 'N30-U01': { amount: 500000, yearly: Y(500000), currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: '', factors: [{ name: 'Revenue uplift', share: 1 }] } };
  assert.deepEqual(tilesOf(pdfCard(ucA(), v)), ['go/inspire Score', 'Feasibility', 'Value a year']);
  assert.deepEqual(tilesOf(pdfCard(ucA(), {})), ['go/inspire Score', 'Feasibility', 'Value a year']);
});

test('(c178-f) the PDF page has no projection table and no Below bar ribbon, valued or not: its only numbers are the three tiles', () => {
  const none = pdfCard(ucA({ elite_status: 'FALLBACK_BELOW_BAR' }), { 'N30-U01': { amount: 0.4, yearly: [], currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: '', factors: [{ name: 'Revenue uplift', share: 1 }] } });
  assert.ok(!none.includes('class="pcard"') && !none.includes('Below bar') && !none.includes('$0') && !none.includes('&lt;$1'));
  assert.ok(none.includes('Not calculated yet'));
  const real = pdfCard(ucA(), { 'N30-U01': { amount: 500000, yearly: Y(500000), currency: 'USD', status: 'calculated', verb: 'GROW REVENUE', story: '', factors: [] } });
  assert.ok(!real.includes('class="pcard"') && !real.includes('class="proj"') && !real.includes('$1.5M') && real.includes('$500K'), 'only the value a year, no projection');
});

test('(c178-g) the PDF text clipper keeps a text that fits whole, and a long text ends after a whole sentence, else after a whole clause', () => {
  const one = 'Revenue recovered from bookings that would otherwise lapse unticketed before the ticketing deadline passes';
  assert.equal(clipText(one, 400), one);
  assert.equal(clipText('Revenue recovered from bookings, that would otherwise lapse unticketed before the ticketing deadline passes', 60), 'Revenue recovered from bookings.');
  const two = 'The desk calls the riskiest bookings first. The sales team then works the ranked list every morning before noon.';
  assert.equal(clipText(two, 60), 'The desk calls the riskiest bookings first.');
});

test('(c178-h) the infographic has no empty card and the why, what and benefit cards each show their whole source sentence', () => {
  const uc = ucA({ 'Tables Involved': 'a.b.orders, a.b.customers' });
  const svg = renderInfographic(uc, { orientation: 'landscape', scenario: 'funnel' }).svg;
  const cards = svg.split('<g data-ig="').slice(1);
  assert.equal(cards.length, 4);
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const want = { why: uc.Statement, what: uc.Solution, benefit: uc['Business Value'] };
  for (const c of cards) {
    const key = c.slice(0, c.indexOf('"'));
    const text = norm([...c.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => unxml(m[1])).join(' '));
    assert.ok(text.length > 0, `${key} card is empty`);
    if (want[key]) assert.ok(text.includes(norm(want[key])) || (key === 'benefit' && text.includes('Waste rate')), `${key} card must hold its whole sentence "${want[key]}" (the benefit card may show its KPI chips instead, c43Infog2), got "${text}"`);
  }
});

test('(c178-i) each of Problem/Opportunity, Solution and Benefits fits its own box on the slide: no text runs into the next heading', async () => {
  const long = 'Telecommunications subscribers experiencing intermittent connectivity degradation abandon contracts disproportionately whenever unresolved infrastructure complaints accumulate unnoticed overnight.';
  const { xml } = await ucSlide(ucA({ Statement: long, Solution: 'Flag risky subscribers.', 'Business Value': 'Keep contracts longer.' }), VALUES);
  const wrap = (t, pt, wPt) => t.split(' ').reduce(([n, line], w) => { const next = line ? `${line} ${w}` : w; return next.length * pt * 0.58 > wPt && line ? [n + 1, w] : [n, next]; }, [1, '']).at(0);
  const boxes = ['Problem/Opportunity', 'Solution', 'Benefits'].map((label) => {
    const sp = xml.split('<p:sp>').find((x) => x.includes(`<a:t>${label}</a:t>`));
    assert.ok(sp, label);
    const [, y] = /<a:off x="-?\d+" y="(-?\d+)"/.exec(sp); const [, cx, cy] = /<a:ext cx="(\d+)" cy="(\d+)"/.exec(sp);
    const paras = [...sp.matchAll(/<a:p>[\s\S]*?<\/a:p>/g)].map((p) => [Number((/sz="(\d+)"/.exec(p[0]) || [0, 1800])[1]) / 100, [...p[0].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unxml(m[1])).join('')]).filter(([, t]) => t);
    const need = paras.reduce((a, [pt, t]) => a + wrap(t, pt, Number(cx) / 12700 - 8) * pt * 1.2, 0);
    return { label, y: Number(y), cy: Number(cy), need, have: Number(cy) / 12700 };
  });
  for (const b of boxes) assert.ok(b.need <= b.have, `${b.label} needs ${b.need.toFixed(0)}pt in a ${b.have.toFixed(0)}pt box`);
  for (let i = 1; i < boxes.length; i += 1) assert.ok(boxes[i - 1].y + boxes[i - 1].cy <= boxes[i].y, `${boxes[i - 1].label} box overlaps ${boxes[i].label}`);
});

const DANGLING = /\b(that|the|to|of|a|an|and|or|but|by|for|with|in|on|at|from|without|across|is|are|was|were|be|their|its|this|every|each)$/i;
const flat = (t) => String(t).trim().replace(/\s+/g, ' ');
const partsOf = (runs) => ['Problem/Opportunity', 'Solution', 'Benefits'].map((l) => { const i = runs.indexOf(l); assert.ok(i >= 0, `has ${l}`); return runs[i + 1]; });
test('(c179-a) every use case slide part is a whole clause of its source: no cut word at its end, no full stop added to a cut, Benefits never repeats Solution', async () => {
  const kr = 'Rescue one in five lapsing bookings within a quarter.';
  const cases = [[ucA(), VALUES], [ucA({ 'Business Value': 'The Ticketing Desk Supervisor watches every booking and flags the ones at risk each morning.', 'Expected Key Results': [{ statement: kr }] }), VALUES]];
  for (const [uc, values] of cases) {
    const { runs } = await ucSlide(uc, values);
    const shown = partsOf(runs); const src = [uc.Statement, uc.Solution, flat(uc['Business Value']) === flat(uc.Solution) ? kr : uc['Business Value']].map(flat);
    shown.forEach((t, i) => {
      assert.ok(src[i].startsWith(t), `"${t}" is the start of "${src[i]}"`);
      assert.ok(!DANGLING.test(t.replace(/[.,;:]$/, '')), `ends on a cut word: ${t}`);
      if (t.endsWith('.')) assert.ok(src[i] === t || src[i].startsWith(`${t} `), `a full stop only after a whole sentence: ${t}`);
    });
    assert.notEqual(flat(shown[1]).toLowerCase(), flat(shown[2]).toLowerCase(), 'Benefits repeats Solution');
    assert.ok(runs.join(' ').split(/\s+/).filter(Boolean).length <= 60);
  }
  for (const uc of UCS) for (const t of partsOf(ucOf(displayId(uc.No))[0].runs)) assert.ok(!DANGLING.test(t.replace(/[.,;:]$/, '')) && !/[^.!?]\.\.$/.test(t), `${uc.No}: ${t}`);
});
test('(c179-b) the use case slide shows the go/inspire score and the feasibility as chips beside the value, inside the 60 words', async () => {
  const { runs } = await ucSlide(ucA(), VALUES);
  assert.ok(runs.some((r) => /^go\/inspire \d+(\.\d)?$/.test(r)), 'go/inspire score chip');
  assert.ok(runs.some((r) => /^Feasibility \d+(\.\d)?$/.test(r)), 'feasibility chip');
  for (const uc of UCS) assert.ok(ucOf(displayId(uc.No))[0].runs.some((r) => /^go\/inspire \d/.test(r)), `${uc.No} score chip`);
});
