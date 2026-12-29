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
const ARGS = { businessName: 'Retail', useCases: rows, values: {}, language: 'English', date: '2026-11-27', foundations: [], summary: ['Retail sells through stores and the web.'] };
const isSep = (p) => p.kind === 'domain' && /class="opener sep"/.test(p.svg);

test('REQ-668: the executive summary follows the cover (only the contents page between), is one page, and precedes every domain page', () => {
  const pages = agentPdf.agentPdfPages(ARGS);
  assert.equal(pages[0].kind, 'cover');
  const exec = pages.findIndex((p) => p.kind === 'exec');
  assert.deepEqual(pages.slice(1, exec).map((p) => p.kind), exec === 1 ? [] : ['contents'], 'only the contents page sits between the cover and the executive summary');
  assert.ok(exec >= 1 && exec <= 2);
  assert.notEqual(pages[exec + 1].kind, 'exec', 'executive summary is one page');
  assert.ok(pages.findIndex((p) => p.kind === 'domain') > exec);
});

test('REQ-668: every domain summary is exactly one page that fits (nothing below the page, no continuation page)', { timeout: 300000 }, async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
    const pages = agentPdf.agentPdfPages(ARGS);
    const seps = pages.map((p, i) => (isSep(p) ? i : -1)).filter((i) => i >= 0);
    assert.ok(seps.length > 0);
    const bad = [];
    for (const at of seps) {
      const sum = pages[at + 1];
      assert.ok(sum.kind === 'domain' && sum.domain === pages[at].domain && !isSep(sum), `domain ${pages[at].domain}: summary follows its separator`);
      assert.notEqual(pages[at + 2]?.kind, 'domain', `domain ${pages[at].domain}: no second summary page`);
      await page.setContent(`<html><body style="margin:0">${sum.svg}</body></html>`);
      await page.evaluate(() => { const d = document.querySelector('foreignObject').firstElementChild; document.body.innerHTML = ''; document.body.appendChild(d); });
      const r = await page.evaluate(() => {
        const ct = document.querySelector('.content'); const cb = ct.getBoundingClientRect(); let over = 0;
        for (const e of ct.querySelectorAll('*:not(svg *):not(svg)')) { const b = e.getBoundingClientRect(); if (b.height && b.bottom > cb.bottom + 1) over += 1; }
        const clipped = [...ct.querySelectorAll('.opener, .opener *')].filter((e) => e.clientHeight && e.scrollHeight > e.clientHeight + 2).length;
        return { over, clipped, over2: ct.scrollHeight > ct.clientHeight + 2, has: Boolean(ct.querySelector('.domstats')) };
      });
      if (!r.has) bad.push(`domain ${sum.domain} summary has no stats`);
      if (r.over || r.clipped || r.over2) bad.push(`domain ${sum.domain} summary overflows its page`);
    }
    assert.deepEqual(bad, []);
  } finally { await browser.close(); }
});
