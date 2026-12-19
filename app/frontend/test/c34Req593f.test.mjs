// REQ-593f (Amr 30 Nov: "add one slide for business value disclaimer, and in pdf make is visible"). Fails on f29591031.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS, flat } from './c27x_fixture.mjs';

const require = createRequire(import.meta.url);
const disclaimer = require('../../backend/lib/valueDisclaimer.json');

test('the value section page of the PDF shows the business-value disclaimer', () => {
  const pages = agentPdfPages(ARGS).filter((p) => /data-section="value"/.test(p.svg));
  assert.ok(pages.length, 'a value section page');
  assert.ok(pages.some((p) => flat(p.svg).includes(flat(disclaimer.full))), 'value page carries the disclaimer full text');
});

// REQ-593f (Amr 30 Nov: "change the theme ... to: Problem/Opportunity, Solution, Benefits, Value"): the use-case cards use the same four names, and the
// infographic Solution box shows a use case's solution, not its problem statement. Fails on db5284727.
test('the use-case cards read Problem/Opportunity, Solution, Benefits (no Statement or Business Value label)', () => {
  const cards = agentPdfPages(ARGS).filter((p) => p.kind === 'cards');
  assert.ok(cards.length, 'cards pages');
  for (const p of cards) {
    assert.ok(!/>\s*(Statement|Business Value)\s*</.test(p.svg), `p.${p.kind}: an old label is left`);
  }
  assert.ok(cards.some((p) => />\s*Problem\/Opportunity\s*</.test(p.svg) && />\s*Benefits\s*</.test(p.svg)), 'the new labels are on the cards');
});

test('the infographic Solution box shows a solution text', () => {
  const ig = agentPdfPages(ARGS).find((p) => p.kind === 'infographic');
  assert.ok(ig, 'an infographic page');
  const text = flat(ig.svg);
  assert.ok(ROWS.some((r) => r.Solution && text.includes(flat(r.Solution).slice(0, 30))), 'a use case solution is on the infographic page');
  assert.ok(!ROWS.some((r) => r.Statement && text.includes(flat(r.Statement).slice(0, 30))), 'no problem statement stands in for the solution');
});

// REQ-593g + REQ-593g-2 (Amr 30 Nov: "one page/slide for each use case, put use case ID in title", "add projection to the same page too"). Fails on 17e3f318d.
const VALUED = ROWS.slice(0, 13);
const values = {};
VALUED.forEach((r, i) => {
  const amt = Math.round((0.8 + i * 0.3) * 6e5);
  values[r.No] = { amount: amt, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: `Acting on ${String(r.Name).toLowerCase()} returns about ${Math.round(amt / 1e5) / 10}M a year once it runs every week.`,
    yearly: [1, 2, 3].map((y) => ({ year: y, low: Math.round(amt * y * 0.25), likely: Math.round(amt * y * 0.4), high: Math.round(amt * y * 0.55) })),
    factors: [{ name: 'Margin kept', share: 0.6, formula: 'buyers kept x margin per buyer' }, { name: 'Cost avoided', share: 0.4, formula: 'calls avoided x cost per call' }] };
});
const VARGS = { ...ARGS, values };
const ucPages = (args) => agentPdfPages(args).filter((p) => ['cards', 'story'].includes(p.kind));
const pageOf = (pages, id) => pages.filter((p) => new RegExp(`<article[^>]*data-uc="${id}"`).test(p.svg));

test('(g1) every use case has exactly one page and its kicker starts with its UC id', () => {
  for (const args of [ARGS, VARGS]) {
    const pages = ucPages(args);
    assert.equal(pages.length, ROWS.length, `${pages.length} use case pages for ${ROWS.length} use cases`);
    for (const r of ROWS) {
      const mine = pageOf(pages, String(r.No));
      assert.equal(mine.length, 1, `${r.No} has ${mine.length} pages`);
      assert.match(mine[0].svg, new RegExp(`<div class="kick">\\s*${r.No} `), `${r.No} kicker starts with its id`);
    }
  }
});

test('(g3) a valued use case page has the 3-year projection with Year 1..3 and low, likely, high; an unvalued one has none', () => {
  const pages = ucPages(VARGS);
  for (const r of ROWS) {
    const p = pageOf(pages, String(r.No))[0].svg;
    if (!values[r.No]) { assert.ok(!/class="pcard"/.test(p), `${r.No} is unvalued and has no projection`); continue; }
    assert.ok(/class="pcard"/.test(p), `${r.No} has the projection card`);
    const t = flat(p);
    for (const w of ['Year 1', 'Year 2', 'Year 3', 'Low', 'Likely', 'High']) assert.ok(t.includes(w), `${r.No} projection shows ${w}`);
  }
});

test('(g4) no use case has a separate story page any more', () => {
  assert.equal(agentPdfPages(VARGS).filter((p) => p.kind === 'story').length, 0);
  assert.ok(!agentPdfPages(VARGS).some((p) => /data-story=/.test(p.svg)));
});

test('(g2) a use case page holds the scores, the charts, Problem/Opportunity, Solution, Benefits, the facts box and the value box, all inside the page', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    for (const p of ucPages(VARGS)) {
      await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const r = await page.evaluate(() => {
        const q = (s) => document.querySelectorAll(`.content ${s}`).length;
        const labels = [...document.querySelectorAll('.content .uc h5')].map((e) => e.textContent.trim().toLowerCase());
        let out = 0; const ct = document.querySelector('.content'); if (ct.scrollHeight > ct.clientHeight + 2) out += 1;
        for (const e of document.querySelectorAll('.content *:not(svg *):not(svg)')) { const b = e.getBoundingClientRect(); if (b.width && (b.right > 795 || b.bottom > 1124 || b.left < -1 || b.top < -1)) out += 1; }
        return { scores: q('table.chipsrow td'), charts: q('.ucharts svg'), proj: q('.pcard'), facts: q('table.kv'), stake: q('.stake'), labels, out, id: document.querySelector('.uc .kick')?.textContent.trim() };
      });
      assert.ok(r.scores >= 4, `${r.id}: scores row`);
      assert.ok(r.charts >= 1 && (r.charts >= 2 || r.proj === 1), `${r.id}: both charts or the projection`);
      assert.ok(r.facts === 1 && r.stake === 1, `${r.id}: facts box and value box`);
      for (const l of ['problem/opportunity', 'solution', 'benefits']) assert.ok(r.labels.includes(l), `${r.id}: ${l}`);
      assert.equal(r.out, 0, `${r.id}: ${r.out} elements outside the page`);
    }
  } finally { await browser.close(); }
});

// REQ-593g-3 L5k (Amr 30 Nov: "make the boxes at the top smaller, the top is not organized, make it look nice and tidy"). Fails on 2cd3f1bd7.
test('(g5) the top of every use case page is tidy: score boxes equal and small, one-line labels, ribbons on the same left edge, one gap between rule, scores, ribbons and charts', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    for (const p of ucPages(VARGS)) {
      await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const r = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect();
        const cells = [...document.querySelectorAll('.uc table.stats td')];
        const row = box(document.querySelector('.uc table.stats'));
        const band = box(document.querySelector('.uc .band'));
        const rib = [...document.querySelectorAll('.uc .ribbons .ribbon')].map(box);
        const ch = document.querySelector('.uc .ucharts');
        const rows = rib.length ? document.querySelector('.uc .ribbons').getBoundingClientRect() : null;
        return {
          n: cells.length, tops: new Set(cells.map((c) => Math.round(box(c).top))).size, heights: new Set(cells.map((c) => Math.round(box(c).height))).size, rowH: row.height,
          wrap: cells.filter((c) => { const l = c.querySelector('.l'); return l.scrollWidth > l.clientWidth + 1 || box(l).height > 18; }).map((c) => c.querySelector('.l').textContent),
          ribH: new Set(rib.map((b) => Math.round(b.height))).size, ribLeft: rib.length ? Math.round(rib[0].left - cells[0].getBoundingClientRect().left) : 0,
          gaps: [row.top - band.bottom, rows ? rows.top - row.bottom : null, ch ? box(ch).top - (rows ? rows.bottom : row.bottom) : null].filter((g) => g !== null).map(Math.round),
        };
      });
      const id = /data-uc="([^"]+)"/.exec(p.svg)?.[1];
      assert.ok(r.n >= 4, `${id}: score boxes`);
      assert.equal(r.tops, 1, `${id}: same top`); assert.equal(r.heights, 1, `${id}: same height`);
      assert.deepEqual(r.wrap, [], `${id}: labels on one line`);
      assert.ok(r.rowH <= 56, `${id}: scores row ${r.rowH}px is no taller than 56px`);
      assert.ok(r.ribH <= 1, `${id}: ribbons share one height`);
      assert.ok(Math.abs(r.ribLeft) <= 1, `${id}: ribbons start at the scores' left edge (${r.ribLeft})`);
      assert.ok(Math.max(...r.gaps) - Math.min(...r.gaps) <= 2, `${id}: one gap between rule, scores, ribbons, charts: ${r.gaps}`);
    }
  } finally { await browser.close(); }
});

// REQ-593g L5t: the card ends above the page footer (8 px gap) and nothing inside it runs past its bottom padding. Fails on 5646cbf30.
test('(g6) on every use case page the card frame ends at least 8px above the footer, and its content stays inside the card', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const longVals = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { ...v, factors: [{ name: 'Margin kept', share: 0.6, formula: '8,352 times a year × 1 person × 1.8 hours saved × 62 USD an hour, kept at 70% after the pilot review' }, { name: 'Cost avoided', share: 0.4, formula: '400 people × 2% of their time back × 1,800 hours a year × 48 USD an hour' }] }]));
    for (const p of [...ucPages(VARGS), ...ucPages({ ...ARGS, values: longVals })]) {
      await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const r = await page.evaluate(() => {
        const card = document.querySelector('.content .uc').getBoundingClientRect();
        const ftr = document.querySelector('.ftr').getBoundingClientRect();
        const pad = parseFloat(getComputedStyle(document.querySelector('.content .uc')).paddingBottom);
        let low = 0; for (const e of document.querySelectorAll('.content .uc *:not(svg *)')) { const b = e.getBoundingClientRect(); if (b.height) low = Math.max(low, b.bottom); }
        return { gap: ftr.top - card.bottom, inner: card.bottom - pad - low };
      });
      const id = /data-uc="([^"]+)"/.exec(p.svg)?.[1];
      assert.ok(r.gap >= 8, `${id}: card ends ${r.gap}px above the footer (needs 8)`);
      assert.ok(r.inner >= -1, `${id}: content runs ${-r.inner}px into the card's bottom padding`);
    }
  } finally { await browser.close(); }
});

// RC2-W4-10: the At a glance Value box says what the count counts, not a bare "1 / 2".
test('RC2-W4-10: the At a glance Value box reads "N of M use cases", not a bare fraction', () => {
  const ig = agentPdfPages(ARGS).find((p) => p.kind === 'infographic');
  const box = flat(ig.svg).match(/\b\d+ of \d+ use cases[^.<]*/);
  assert.ok(box, 'an "N of M use cases" text on the At a glance page');
  const [, n, tot] = /(\d+) of (\d+)/.exec(box[0]);
  assert.ok(!flat(ig.svg).includes(`${n} / ${tot}`), `no bare "${n} / ${tot}" text`);
});

// REQ-593g-2 (Amr 30 Nov: "add projection to the same page too"): a crowded use case page keeps its projection and still fits the page (a live walk found it dropped). Fails before the fix.
test('(g7) a use case page crowded with long texts still has the 3-year projection and nothing runs off the page', { timeout: 300000 }, async () => {
  const L = (n) => 'Customers who signed up in earlier cohorts may have become inactive and the business cannot tell. '.repeat(n);
  const r0 = { ...ROWS[0], Statement: L(4), Solution: L(4), 'Business Value': L(4), 'Measures of Success': [L(4), L(3)], 'Financial Benefits': [L(3), L(3)], 'Non-Financial Benefits': [L(3), L(3)],
    'Expected Key Results': [{ statement: 'Decrease the dormant customer count within two quarters.' }], KPIs: [{ name: 'Dormant Cohort Customer Count', direction: 'down', unit: 'count' }] };
  const pages = agentPdfPages({ ...ARGS, useCases: [r0], values: { [r0.No]: values[ROWS[0].No] } }).filter((p) => p.kind === 'cards');
  assert.equal(pages.length, 1, 'one page for the use case');
  const t = flat(pages[0].svg);
  assert.ok(/class="pcard"/.test(pages[0].svg), 'the projection card is on the page');
  for (const w of ['Year 1', 'Year 2', 'Year 3', 'Low', 'Likely', 'High']) assert.ok(t.includes(w), `projection shows ${w}`);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await page.setContent(`<html><body style="margin:0">${pages[0].svg}</body></html>`);
    await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
    const out = await page.evaluate(() => {
      let n = 0; const ct = document.querySelector('.content'); if (ct.scrollHeight > ct.clientHeight + 2) n += 1;
      for (const e of document.querySelectorAll('.content *:not(svg *):not(svg)')) { const b = e.getBoundingClientRect(); if (b.width && (b.right > 795 || b.bottom > 1124 || b.left < -1 || b.top < -1)) n += 1; }
      return n;
    });
    assert.equal(out, 0, `${out} elements outside the page`);
  } finally { await browser.close(); }
});
