// REQ-594c live walk on a finished run (--session <id>); the read-only demo run has no value dialog (no Calculate/Edit value button), so it cannot be used: open a use case value dialog, tick Brand perception and External factor on the Kinds page,
// then check each ticked kind got its own driver page and the Market and public data page shows. One extra shot per page; the row shot is the last page.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const SEEN = { pages: [], notes: [] };
export const spec = {
  id: 'REQ-594c', title: 'Value dialog: Brand perception and External factor kinds get driver pages and the Market page', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const out = a.out; const vp = a.viewport || page.viewportSize().width;
    const dlg = page.locator('[role=dialog]');
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await dlg.first().waitFor({ state: 'visible', timeout: 20000 });
    // An already valued row opens the Edit value choice dialog first (no Next button); Recalculate opens the wizard (run 191475307824599: kinds [] pages []).
    const recalc = dlg.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await dlg.first().locator('ol[aria-label="Steps"]').waitFor({ timeout: 60000 });
    const shot = async (tag) => { await page.screenshot({ path: `${out}/shots/REQ-594c_${vp}_${tag}.png` }).catch(() => {}); };
    const heading = async () => (await dlg.first().locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null)) || '';
    const next = dlg.getByRole('button', { name: /^Next/ });
    // reach the Kinds page
    for (let i = 0; i < 12; i++) {
      if (await dlg.getByRole('checkbox', { name: /^Include / }).count()) break;
      for (let w = 0; w < 40 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await next.count())) break;
      await next.first().click().catch(() => {}); await page.waitForTimeout(1500);
    }
    SEEN.kinds = await dlg.getByRole('checkbox', { name: /^Include / }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')));
    for (const label of ['Include Brand perception', 'Include External factor']) {
      const cb = dlg.getByRole('checkbox', { name: label });
      if (await cb.count()) { if (!(await cb.isChecked())) await cb.check({ force: true }).catch(() => {}); SEEN[label] = await cb.isChecked(); } else SEEN[label] = 'missing';
    }
    await shot('kinds');
    SEEN.ticked = await dlg.getByRole('checkbox', { name: /^Include / }).evaluateAll((l) => l.filter((e) => e.checked).map((e) => e.getAttribute('aria-label')));
    // step through every page after Kinds, recording its data-wizard-page and text
    for (let i = 0; i < 14; i++) {
      for (let w = 0; w < 40 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await next.count())) break;
      await next.first().click().catch(() => {}); await page.waitForTimeout(1500);
      const pg = await heading(); const txt = (await dlg.first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      SEEN.pages.push({ pg, txt: txt.slice(0, 160) }); await shot(`p${i + 1}_${pg.replace(/\W+/g, '_')}`);
      if (/^Terms/i.test(pg) || /terms/i.test(pg)) break;
    }
    console.log('REQ594c', JSON.stringify(SEEN));
  },
  async expect() {
    const c = checks();
    c.ok(SEEN.kinds?.includes('Include Brand perception'), `no Brand perception kind: ${JSON.stringify(SEEN.kinds)}`);
    c.ok(SEEN.kinds?.includes('Include External factor'), `no External factor kind: ${JSON.stringify(SEEN.kinds)}`);
    c.ok(SEEN['Include Brand perception'] === true, 'Brand perception not ticked');
    c.ok(SEEN['Include External factor'] === true, 'External factor not ticked');
    const joined = JSON.stringify(SEEN.pages);
    c.ok(/driver:brand/i.test(joined) || /Brand perception/i.test(joined), `no Brand perception driver page: ${joined.slice(0, 400)}`);
    c.ok(/driver:external/i.test(joined) || /External factor/i.test(joined), `no External factor driver page: ${joined.slice(0, 400)}`);
    c.ok(/market/i.test(joined), `no Market and public data page: ${joined.slice(0, 400)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
