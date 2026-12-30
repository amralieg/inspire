import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const show = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(ROOT, 'app/backend/showcase/kinds-retail.json.br'))));
const base = show.inspire['GET /api/inspire/results?session_id=2001'].body.results.domains.flatMap((d) => d.use_cases);
const useCases = Array.from({ length: 200 }, (_, i) => ({ ...base[i % base.length], No: `P${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String((i % 20) + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}` }));
const values = Object.fromEntries(useCases.map((r, i) => [r.No, { amount: 500000 + i * 1000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: 'Acting on it returns a yearly gain.',
  yearly: [1, 2, 3].map((year) => ({ year, low: 1e5 * year, likely: 2e5 * year, high: 3e5 * year })), factors: [] }]));
const ARGS = { businessName: 'Retail', useCases, values, language: 'English', date: '2026-12-06', foundations: [], summary: ['Retail sells through stores and the web.'] };
const REFERENCE = fs.readFileSync(path.join(HERE, 'pdfLayoutW86Reference.js'), 'utf8');

test('REQ-1257: the layout reads fewer styles and makes no ancestor search per node, with the same pages as before', { timeout: 180000 }, async () => {
  const ui = await openUi('results', REVIEW_STATE, '', {});
  try {
    const out = await ui.page.evaluate(async ({ args, reference }) => {
      const { agentPdfPages, LAYOUT_PASS } = await import('/src/lib/docgen/agentPdf.js');
      const { domLayout } = await import('/src/lib/docgen/pdfLayout.js');
      const before = (await import(URL.createObjectURL(new Blob([reference], { type: 'text/javascript' })))).domLayout;
      const svgs = agentPdfPages(args).map((p) => p.svg);
      const read = async (make) => {
        const layout = make(document); const pages = [];
        let reads = 0; let closest = 0;
        let restore = () => {};
        const step = LAYOUT_PASS || 1;
        try {
          for (let at = 0; at < svgs.length; at += step) {
            const part = svgs.slice(at, at + step);
            const run = layout.many ? layout.many(part) : Promise.all(part.map((s) => layout(s)));
            const win = document.querySelector('iframe')?.contentWindow;
            if (win && !win.__counted) {
              win.__counted = true;
              const orig = win.Element.prototype.closest;
              win.Element.prototype.closest = function (...a) { closest += 1; return orig.apply(this, a); };
              restore = () => { win.Element.prototype.closest = orig; };
              const get = win.getComputedStyle.bind(win);
              win.getComputedStyle = (...a) => { reads += 1; return new Proxy(get(...a), { get: (t, k) => { reads += 1; return t[k]; } }); };
            }
            pages.push(...(await run));
          }
        } finally { restore(); layout.done(); }
        return { reads, closest, pages: pages.map((p) => JSON.stringify(p)) };
      };
      const a = await read(before); const b = await read(domLayout);
      return { before: a.reads, now: b.reads, closestBefore: a.closest, closestNow: b.closest, same: a.pages.length === b.pages.length && a.pages.every((p, i) => p === b.pages[i]), n: svgs.length };
    }, { args: ARGS, reference: REFERENCE });
    console.log(`REQ-1257 style reads: before ${out.before}, now ${out.now}; closest calls: before ${out.closestBefore}, now ${out.closestNow}; pages ${out.n}`);
    assert.ok(out.same, 'the pages are laid out as before');
    assert.ok(out.now < out.before, `${out.now} style reads against ${out.before}`);
    assert.ok(out.closestBefore > 0 && out.closestNow === 0, `${out.closestNow} ancestor searches against ${out.closestBefore}`);
  } finally { await ui.close(); }
});
