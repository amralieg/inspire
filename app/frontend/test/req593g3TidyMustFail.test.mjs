// REQ-593g-3 planted must-fail companion of c34Req593f.test.mjs (g5): the same tidy measure (score boxes equal height, row at most 56px) is taken on the real
// use case page (must-keep) and on a temp copy of that page with the untidy layout planted (one tall score box), which it must reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS } from './c27x_fixture.mjs';

const require = createRequire(import.meta.url);
const values = {};
ROWS.slice(0, 3).forEach((r, i) => { const amt = (i + 1) * 600000; values[r.No] = { amount: amt, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', yearly: [1, 2, 3].map((y) => ({ year: y, low: amt * y * 0.25, likely: amt * y * 0.4, high: amt * y * 0.55 })), factors: [] }; });
const page = agentPdfPages({ ...ARGS, values }).find((p) => p.kind === 'cards');

async function tidy(extraCss) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const pg = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    await pg.setContent(`<html><body style="margin:0"><style>${extraCss}</style>${page.svg}</body></html>`);
    await pg.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; const st = document.querySelector('style'); document.body.innerHTML = ''; document.body.appendChild(st); document.body.appendChild(d); });
    return await pg.evaluate(() => {
      const cells = [...document.querySelectorAll('.uc table.stats td')];
      const h = new Set(cells.map((c) => Math.round(c.getBoundingClientRect().height)));
      return cells.length >= 4 && h.size === 1 && document.querySelector('.uc table.stats').getBoundingClientRect().height <= 56;
    });
  } finally { await browser.close(); }
}
test('REQ-593g-3 must-keep: the real use case page top is tidy', { timeout: 120000 }, async () => { assert.equal(await tidy(''), true); });
test('REQ-593g-3 must-fail: the same measure rejects a copy with one tall score box', { timeout: 120000 }, async () => { assert.equal(await tidy('.uc table.stats td:first-child{height:140px !important}'), false); });
