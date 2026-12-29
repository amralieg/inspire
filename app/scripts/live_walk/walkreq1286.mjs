// REQ-1286: Review, tick one case, "Calculate value for 1", value dialog: no By group, no movement options, no per-record question (REQ-472/474 hold).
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
    if (await d.locator('[data-scope-choice=all]').count()) await d.locator('[data-scope-choice=all]').first().click();
    await eachPage(page, d, async (dd) => { texts.push(clean(await dd.innerText().catch(() => ''))); });
    a.facts = { texts };
  },
  async expect(_p, a) {
    const t = (a.facts || { texts: [] }).texts; const out = [];
    if (!t.length || !t[0]) return ['the value dialog did not open'];
    for (const r of BANNED) if (t.some((x) => r.test(x))) out.push(`value dialog shows ${r}`);
    return out;
  },
};
main(spec, import.meta.url);
