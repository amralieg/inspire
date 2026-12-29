// REQ-1286: Review, tick one case, "Calculate value for 1", value dialog: no By group, no movement options, no per-record question (REQ-473), and REQ-472/474 hold: titled for the case, first step Include boxes with the AI's likely value, the economic trend section.
// Usage: --session <finished Discover run id>.
import { main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
import { eachPage } from './walkValueDialog.mjs';
import { clean } from './walknw.mjs';
export const BANNED = [/By group/i, /movement/i, /How does your business measure the value of each record/i];
export const spec = {
  id: 'REQ-1286', title: 'Value dialog for one ticked case: no By group, no movement options', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const boxes = page.getByRole('checkbox', { name: UC_SELECT });
    await boxes.first().waitFor({ timeout: 90000 }); await boxes.first().check();
    const bulk = page.getByRole('button', { name: /^Calculate value for 1$/ }).first();
    await bulk.waitFor({ timeout: 30000 });
    await bulk.click();
    const d = page.locator('[role=dialog]').first(); await d.waitFor({ timeout: 30000 });
    const texts = [clean(await d.innerText())];
    const title = clean(await d.locator('#calculate-value-title').first().innerText().catch(() => ''));
    if (await d.locator('[data-scope-choice=all]').count()) await d.locator('[data-scope-choice=all]').first().click();
    const pages = []; const likely = []; let includes = 0; let first = '';
    await eachPage(page, d, async (dd) => {
      const pg = await dd.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => '');
      if (!pages.length) { first = pg || ''; includes = await dd.locator('input[data-driver-id]').count(); }
      pages.push(pg || '?');
      likely.push(clean(await dd.locator('[data-likely-value]').first().innerText({ timeout: 1500 }).catch(() => '')));
      texts.push(clean(await dd.innerText().catch(() => '')));
    });
    a.facts = { texts, title, pages, first, includes, likely: likely.filter(Boolean) };
  },
  async expect(_p, a) {
    const t = (a.facts || { texts: [] }).texts; const out = [];
    if (!t.length || !t[0]) return ['the value dialog did not open'];
    for (const r of BANNED) if (t.some((x) => r.test(x))) out.push(`value dialog shows ${r}`);
    const f = a.facts;
    if (!/^Calculating Value at Stake for \S/.test(f.title || '')) out.push(`dialog title is "${f.title || ''}", expected "Calculating Value at Stake for <case name>" (REQ-472)`);
    if (f.first !== 'kinds' || !(f.includes > 0)) out.push(`first step is "${f.first || 'none'}" with ${f.includes || 0} Include boxes, expected the kinds step with Include boxes (REQ-472)`);
    if (!(f.likely || []).some((l) => /Likely value \(AI\)/.test(l))) out.push('no "Likely value (AI)" anchor on any page (REQ-474)');
    if (!t.some((x) => /Economic trend|Market and customer factors/.test(x))) out.push('no economic trend / market factor section in the dialog (REQ-474)');
    return out;
  },
};
main(spec, import.meta.url);
