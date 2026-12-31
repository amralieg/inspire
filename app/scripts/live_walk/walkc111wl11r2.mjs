// c111wl11r2: one-row walks for REQ-AUD-08, REQ-530 and REQ-563 on an installed App. Usage: --row aud08|530|563 (walk only, no product change).
//  aud08: the Run page lists each built MVP App with an Open App link to its own App URL (the person can run it).
//  530:   the Start page value strip: saved hours x the hourly rate equals the saved amount shown (the consultant-saved number reads from the same inputs).
//  563:   a run that holds documents offers a Download; the first PDF it gives is a real PDF (magic bytes, size, at least one page).
import { checks, main } from './rowwalk.mjs';
const row = (() => { const i = process.argv.indexOf('--row'); return i >= 0 ? process.argv[i + 1] : ''; })();
const ev = (k, v) => console.log('EVID', row, k, JSON.stringify(v).slice(0, 600));
const seen = {};
const money = (s) => { const m = /\$([\d.,]+)\s*([KM]?)/.exec(String(s)); return m ? Number(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6 }[m[2]] || 1) : NaN; };
const SPECS = {
  aud08: {
    // The one 400 is a refusal the page handles: a leftover walk use case names a source table that was since dropped ("is not usable ... could not read this table's type"); declared, not hidden (named in the result).
    expectedBad: ['400 POST /api/grouping/profile'],
    id: 'REQ-AUD-08', title: 'Run page: each built App has an Open App link to its own App URL', needs: [], route: () => '/#/run',
    async steps(page) { await page.waitForTimeout(8000); seen.body = (await page.locator('body').innerText()).replace(/\s+/g, ' '); seen.links = await page.locator('a:has-text("Open App")').evaluateAll((l) => l.map((a) => a.href)); ev('openAppLinks', seen.links); ev('text', seen.body.slice(0, 700)); },
    async expect() { const c = checks(); c.ok(seen.links.length > 0, `no Open App link on the Run page: ${seen.body.slice(0, 300)}`); c.ok(seen.links.every((h) => /^https:\/\/[^/]+\.databricksapps\.com/.test(h)), `an Open App link is not an App URL: ${seen.links.join(',')}`); return c.failures; },
  },
  530: {
    id: 'REQ-530', title: 'Start page value strip: saved hours x rate equals the saved amount', needs: [], route: () => '/#/start',
    async steps(page) { await page.waitForTimeout(8000); seen.body = (await page.locator('body').innerText()).replace(/\s+/g, ' '); seen.m = /OVERALL SAVED\s+(\$[\d.,]+[KM]?)\s+([\d,]+)\s*h\s*[×x]\s*\$([\d.,]+)\s*\/h/.exec(seen.body); ev('saved', seen.m); },
    async expect() { const c = checks(); if (!c.ok(seen.m, `the OVERALL SAVED strip is missing or reads differently: ${seen.body.slice(0, 300)}`)) return c.failures; const shown = money(seen.m[1]); const calc = Number(seen.m[2].replace(/,/g, '')) * Number(seen.m[3].replace(/,/g, '')); ev('shownVsCalc', { shown, calc }); c.ok(Math.abs(shown - calc) / calc < 0.01, `shown ${seen.m[1]} but ${seen.m[2]} h x $${seen.m[3]}/h = ${calc}`); return c.failures; },
  },
  563: {
    id: 'REQ-563', title: 'A run with documents offers a Download; the PDF is a real PDF', needs: [], route: () => '/#/start',
    async steps(page) {
      await page.waitForTimeout(8000);
      const card = page.locator('div,section,article').filter({ hasText: /[1-9]\d* documents/ }).filter({ has: page.getByRole('button', { name: /^Download/ }) }).last();
      seen.cards = await card.count(); ev('cardsWithDocs', seen.cards);
      await card.getByRole('button', { name: /^Download/ }).first().click(); await page.waitForTimeout(2000);
      seen.menu = (await page.locator('[role=menu],[role=dialog],[data-download-menu]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600); ev('menu', seen.menu);
      const item = page.getByRole('menuitem', { name: /pdf/i }).or(page.getByRole('button', { name: /pdf/i })).or(page.getByText(/\.pdf|PDF/).first()).first();
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), item.click()]);
      const { readFileSync } = await import('node:fs'); const p = await dl.path(); const buf = readFileSync(p);
      seen.pdf = { name: dl.suggestedFilename(), size: buf.length, magic: buf.subarray(0, 5).toString(), pages: (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length };
      ev('pdf', seen.pdf);
    },
    async expect() { const c = checks(); c.ok(seen.cards > 0, 'no run card with documents and a Download button'); c.ok(seen.pdf && seen.pdf.magic === '%PDF-', `not a PDF: ${JSON.stringify(seen.pdf)}`); c.ok(seen.pdf && seen.pdf.size > 5000 && seen.pdf.pages >= 1, `PDF too small or no page: ${JSON.stringify(seen.pdf)}`); return c.failures; },
  },
};
export const spec = SPECS[row] || { id: 'REQ-C111WL11R2', title: 'unknown --row', needs: [], route: () => '/', async steps() {}, async expect() { return [`--row must be aud08, 530 or 563, got ${row}`]; } };
main(spec, import.meta.url);
