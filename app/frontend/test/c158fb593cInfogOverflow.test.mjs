// c158 (REQ-593c): no text in the At a glance page overflows its box, with a long domain name, a long step text and a very large value.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as agentPdf from '../src/lib/docgen/agentPdf.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const require = createRequire(import.meta.url);
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const rows = Object.entries(show.inspire).find(([k]) => k.startsWith('GET /api/inspire/results?'))[1].body.results.domains.flatMap((d) => d.use_cases);
const LONGDOM = 'Supply Chain Logistics and Fulfilment Network Optimisation Programme Office';
const big = (u, i) => ({ ...u, 'Business Domain': i % 2 ? LONGDOM : u['Business Domain'] });
const values = Object.fromEntries(rows.slice(0, 6).map((u, i) => [u.No || u.id, { amount: 987654321 + i, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'x', yearly: [], factors: [] }]));

test('REQ-593c: no text of the At a glance page runs outside its box (long domain names, very large value)', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const p = agentPdf.agentPdfPages({ businessName: 'Retail', useCases: rows.map(big), values, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells.'] }).find((x) => x.kind === 'infographic');
    await page.setContent(`<html><body style="margin:0">${p.svg}</body></html>`);
    await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
    const bad = await page.evaluate(() => [...document.querySelectorAll('.igbox')].flatMap((b) => {
      const br = b.getBoundingClientRect(); const ov = Math.round(b.scrollHeight - b.clientHeight);
      return [...b.querySelectorAll('.v, .l, .nm, .igbar, .igbarrow, .igbarrow > span, .igstep span, p, h3')].filter((e) => {
        const r = e.getBoundingClientRect(); return r.right > br.right - 14 + 1 || r.bottom > br.bottom - 14 + 1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis');
      }).map((e) => `${b.dataset.ig} r${Math.round(e.getBoundingClientRect().right - br.right)} b${Math.round(e.getBoundingClientRect().bottom - br.bottom)} ${e.className || e.tagName} ${e.textContent.slice(0, 30)} w${e.scrollWidth}/${e.clientWidth} fs${getComputedStyle(e).fontSize}`);
    }));
    assert.deepEqual(bad, []);
  } finally { await browser.close(); }
});
