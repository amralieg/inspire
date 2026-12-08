// c43_infog2 (REQ-625, REQ-593c): the use case infographic tells the story. Each of the four parts is a card with a heading, an icon, 2-3 lines of the
// use case's own words and one graphic from its data (key figure, data flow, KPI chips, value bar), inside the page. The test also renders both
// orientations to PNG and prints them as INFOG_PNG lines (base64) so the visual check can be read from the run log.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';

const require = createRequire(import.meta.url);
const UC = { No: 'P01-U01', Name: 'Predict late deliveries before they happen', 'Business Domain': 'Logistics',
  Statement: 'Planners find out about late deliveries only after customers complain, 14.6 hours too late. Late orders cost the network $2.4M a year in refunds.',
  Solution: 'Sample: a model scores every open order, flags the ones likely to miss their date and suggests a reroute.',
  'Analytics Technique': 'Classification', 'Tables Involved': 'main.sales.orders, main.sales.shipments, main.ops.carriers',
  'Business Value': 'Fewer refunds and happier customers. At stake: $2.4M a year.', KPIs: [{ name: 'On-time delivery rate', direction: 'increase' }, { name: 'Refund cost', direction: 'decrease' }],
  Beneficiary: 'Logistics planners', Sponsor: 'COO', 'Decision Cadence': 'Hourly', serving_summary: 'Planner dashboard: late orders by risk' };
const part = (svg, k) => new RegExp(`<g data-ig="${k}">(.*?)(?=<g data-ig=|</svg>)`, 's').exec(svg)?.[1] || '';

test('each infographic part has a heading, an icon, its own words and a graphic from the use case data', () => {
  for (const orientation of ['landscape', 'portrait']) {
    const svg = infographicFor(UC, { orientation, scenario: 'journey' });
    for (const [k, gfx] of [['why', 'figure'], ['what', 'flow'], ['benefit', 'kpis'], ['value', 'valuebar']]) {
      const p = part(svg, k);
      assert.ok(p.includes(`data-gfx="${gfx}"`), `${orientation} ${k}: graphic ${gfx}`);
      assert.ok(/data-icon="/.test(p), `${orientation} ${k}: icon`);
      assert.ok((p.match(/<tspan/g) || []).length >= 1, `${orientation} ${k}: its own words`);
    }
    assert.ok(part(svg, 'what').includes('data-icon="database"') && part(svg, 'what').includes('data-icon="brain"'), `${orientation}: the flow runs from the source tables to the model`);
    if (orientation === 'portrait') assert.ok(part(svg, 'what').includes('3 tables'), 'portrait: the flow names the 3 source tables');
    assert.ok(part(svg, 'benefit').includes('On-time delivery rate') && part(svg, 'benefit').includes('data-icon="trendDown"'), `${orientation}: KPI chips with a trend icon`);
  }
});

test('the four parts stay inside the page and their cards; PNGs of both orientations are printed', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const pngDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-infog-')); // per run: a fixed /tmp name may belong to another user (EACCES)
  console.log(`INFOG_DIR ${pngDir}`);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const orientation of ['landscape', 'portrait']) {
      const svg = infographicFor(UC, { orientation, scenario: 'journey' });
      const page = await browser.newPage({ viewport: orientation === 'landscape' ? { width: 1240, height: 698 } : { width: 1240, height: 1754 } });
      await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
      const png = await page.screenshot({ type: 'png' });
      fs.writeFileSync(path.join(pngDir, `infog_${orientation}.png`), png);
      console.log(`INFOG_PNG ${orientation} ${png.toString('base64')}`);
      const bad = await page.evaluate(() => { const out = [];
        for (const g of document.querySelectorAll('[data-ig]')) { const r0 = g.querySelector('rect'); if (!r0) { out.push(`${g.dataset.ig} has no card`); continue; } const card = r0.getBBox();
          for (const el of g.querySelectorAll('text,[data-gfx]')) { const b = el.getBBox(); if (b.x < card.x - 1 || b.y < card.y - 1 || b.x + b.width > card.x + card.width + 1 || b.y + b.height > card.y + card.height + 1) out.push(`${g.dataset.ig} ${el.tagName} ${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.width)}x${Math.round(b.height)}`); } }
        return out; });
      assert.deepEqual(bad, [], `${orientation}: nothing leaves its card`);
      await page.close();
    }
  } finally { await browser.close(); }
});
