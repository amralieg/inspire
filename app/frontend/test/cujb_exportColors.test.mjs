// REQ-631 (C49 CUJ-B colors): every value amount is value red, every go/inspire score is score blue, on every export surface (PDF, PPTX, infographic), whatever the theme accent.
// Walk evidence: the PDF domain page, the deck summary, domain, value and infographic slides and the infographic hero all drew these in the theme teal.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx, agentPptxSlides } from '../src/lib/docgen/agentPptx.js';
import { renderInfographic, SCENARIO_IDS } from '../src/lib/docgen/designs/infographic.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { METRIC_HEX } from '../src/lib/metricStyle.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const RED = METRIC_HEX.value.toUpperCase(); const BLUE = METRIC_HEX.score.toUpperCase();
const VALUES = Object.fromEntries(ROWS.slice(0, 4).map((r, i) => [r.No, { amount: 103200 * (i + 1), currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const IN = { ...ARGS, values: VALUES };
const TEAL = resolveTheme('original', 'databricks', '', 'light');

test('PDF: the domain page score tile is blue, its value tile and its per-domain bars are red or blue by what they measure, and At a glance is coloured', () => {
  const pages = agentPdfPages(IN);
  const doms = pages.filter((p) => p.kind === 'domain' && /class="opener cont"/.test(p.svg));
  assert.ok(doms.length >= 2, 'domain summary pages');
  let sawValueDomain = false; let sawScoreDomain = false;
  for (const p of doms) {
    const cells = [...p.svg.matchAll(/<td><div class="v"([^>]*)>([^<]*)<\/div><div class="l">([^<]*)<\/div><\/td>/g)];
    const score = cells.find((c) => /score/i.test(c[3]));
    assert.ok(score, 'the Best go/inspire Score tile');
    assert.ok(new RegExp(`color:${BLUE}`, 'i').test(score[1]), `Best score tile is ${BLUE}, got ${score[1]}`);
    const money = cells.find((c) => /^\$/.test(c[2]));
    if (money) assert.ok(new RegExp(`color:${RED}`, 'i').test(money[1]), `value tile is ${RED}, got ${money[1]}`);
    const bars = [...p.svg.matchAll(/<span class="tr"><i style="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(bars.length, 'per-domain bars');
    const want = money ? RED : BLUE; sawValueDomain ||= !!money; sawScoreDomain ||= !money;
    for (const s of bars) assert.ok(new RegExp(`background:${want}`, 'i').test(s), `bar is ${want}, got ${s}`);
  }
  assert.ok(sawValueDomain && sawScoreDomain, 'one domain with a value and one without');
  const ig = pages.find((p) => p.kind === 'infographic');
  const tiles = [...ig.svg.matchAll(/<div class="igtile">[\s\S]*?<div class="v"([^>]*)>([^<]*)</g)];
  const sc = tiles.find((t) => /\/ 10/.test(t[2])); const va = tiles.find((t) => /^\$/.test(t[2]));
  assert.ok(sc && new RegExp(`color:${BLUE}`, 'i').test(sc[1]), `At a glance score tile is ${BLUE}`);
  assert.ok(va && new RegExp(`color:${RED}`, 'i').test(va[1]), `At a glance value tile is ${RED}`);
});

test('PPTX: every score text is blue and every value text is red on the summary, domain, value and infographic slides', async () => {
  const bytes = await buildAgentPptx({ ...IN, theme: TEAL });
  const zip = await JSZip.loadAsync(bytes);
  const outline = agentPptxSlides(IN); let scores = 0; let moneys = 0;
  for (const [i, s] of outline.entries()) {
    if (!['summary', 'domain', 'value', 'infographic'].includes(s.kind)) continue;
    const xml = await zip.file(`ppt/slides/slide${i + 1}.xml`).async('string');
    for (const sp of xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g) || []) {
      const text = [...sp.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join('').replace(/[‎‏⁦-⁩]/g, '').trim();
      const col = (sp.match(/<a:rPr[\s\S]*?<a:srgbClr val="(\w{6})"/) || [])[1];
      if (/^\d+\.\d \/ 10$/.test(text)) { scores++; assert.equal(col, BLUE.slice(1), `${s.kind} score "${text}"`); }
      if (/^\$[\d.,]+[KMB]?$/.test(text)) { moneys++; assert.equal(col, RED.slice(1), `${s.kind} value "${text}"`); }
    }
  }
  assert.ok(scores >= 4 && moneys >= 3, `scores ${scores}, values ${moneys}`);
});

const ROW = { ...ROWS[0], 'Business Value': 'Exposure on exceptions confirmed. At stake: $103.2K a year.' };
// N-C50-01 (REQ-544): generated docs round money to three digits, so the story value reads $103K; the hero still prints the statement's $103.2K.
const textFills = (svg, amount = '103\\.2K') => [...svg.matchAll(new RegExp(`<text\\b([^>]*)>(?:<tspan[^>]*>)?\\$${amount}`, 'g'))].map((m) => (m[1].match(/fill="([^"]+)"/) || [])[1]).filter((f) => f !== undefined);
test('infographic: the value amount is value red in every concept and in the story page, not the theme accent', () => {
  let n = 0;
  for (const scenario of SCENARIO_IDS) for (const orientation of ['landscape', 'portrait']) {
    if (scenario === 'waterfall') continue; // a chart: its bars and labels take the gain, loss and total colours, not the amount's
    for (const f of textFills(renderInfographic(ROW, { scenario, orientation, theme: TEAL }).svg)) { n++; assert.equal(f.toUpperCase(), RED, `${scenario}/${orientation} hero`); }
  }
  assert.ok(n >= 4, `the amount is drawn in ${n} places`);
  const story = renderInfographic(ROW, { scenario: 'story', theme: TEAL, value: { amount: 103200, currency: 'USD', yearly: [] } }).svg;
  const fills = textFills(story, '103K'); assert.ok(fills.length, 'story value drawn');
  for (const f of fills) assert.equal(f.toUpperCase(), RED, 'story value');
});

// Inspire runs in any currency: the hero is the value amount whatever symbol or ISO code the statement names it with.
for (const stake of ['AED 2.1M a year', 'EUR 2.1M a year', '€2.1M a year', 'SAR 2.1M a year']) {
  test(`infographic: a "${stake}" hero is value red`, () => {
    const row = { ...ROWS[0], 'Business Value': `Exposure on exceptions confirmed. At stake: ${stake}.` };
    let n = 0;
    for (const scenario of SCENARIO_IDS) {
      if (scenario === 'waterfall') continue;
      const svg = renderInfographic(row, { scenario, orientation: 'landscape', theme: TEAL }).svg;
      for (const m of svg.matchAll(/<text\b([^>]*)>(?:<tspan[^>]*>)?2\.1M/g)) { n++; assert.equal(((m[1].match(/fill="([^"]+)"/) || [])[1] || '').toUpperCase(), RED, `${scenario} hero`); }
    }
    assert.ok(n >= 2, `the amount is drawn in ${n} places`);
  });
}
