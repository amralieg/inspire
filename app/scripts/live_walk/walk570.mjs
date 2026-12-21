// REQ-570: the overall documents are Excel, PDF and PowerPoint; the infographic is offered per use case only. Opens the first run of #/runs, then Review > Overview > Documents > Generate.
// Usage: [--session <id of a finished run this identity launched>] (no args: opens the first readable Finished run) rows REQ-570_<viewport>, shots/REQ-570_<viewport>.png. Nothing is generated.
import { checks, main } from './rowwalk.mjs';
const offered = (page) => page.locator('[data-doc-kind]').evaluateAll((l) => l.map((x) => x.dataset.docKind).sort());
export const spec = {
  id: 'REQ-570', title: 'Overall documents are Excel, PDF, PowerPoint; infographic per use case only', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/#/runs'),
  async steps(page, a) {
    // The first run may be one still starting (Monitor, no Review tabs) or one this identity cannot read (403): filter to Finished and open runs until one shows the Overview tab.
    const overview = page.getByRole('tab', { name: /^Overview/ }).first();
    let opened = false;
    if (a.session) opened = await overview.waitFor({ timeout: 90000 }).then(() => true, () => false); // --session <id>: the run this identity launched (the Runs page also lists other Apps' runs, which the App refuses to this identity)
    for (let i = 0; i < 6 && !opened; i++) {
      await page.goto(page.url().replace(/#.*$/, '') + '#/runs'); await page.waitForTimeout(3000);
      await page.getByText(/^Finished \(\d+\)/).first().click({ timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const open = page.getByRole('button', { name: /^Open$/ });
      if (i >= await open.count()) break;
      await open.nth(i).click({ timeout: 30000 });
      opened = await overview.waitFor({ timeout: 15000 }).then(() => true, () => false);
    }
    a.openedRun = page.url().replace(/^https?:\/\/[^#]*/, '');
    await overview.waitFor({ timeout: 5000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click();
    await page.locator('[data-overview-panel=documents]').click(); await page.waitForTimeout(2000);
    a.overallCards = await page.locator('[data-overall-doc]').evaluateAll((l) => l.map((x) => x.dataset.overallDoc).sort());
    await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click();
    await page.locator('[role=dialog]').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${a.out}/shots/REQ-570_dialog_overall_${page.viewportSize().width}.png` }).catch(() => {});
    a.overallKinds = await offered(page);
    const each = page.locator('[data-doc-scope=each]'); a.eachScope = await each.count();
    if (a.eachScope) { await each.click(); await page.waitForTimeout(800); a.eachKinds = await offered(page); }
    console.log('REQ570 ' + JSON.stringify({ cards: a.overallCards, overall: a.overallKinds, each: a.eachKinds, url: page.url().replace(/^https?:\/\/[^#]*/, '') }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(['pdf', 'pptx', 'xlsx'].every((k) => (a.overallKinds || []).includes(k)), `overall wizard lacks Excel/PDF/PowerPoint: ${a.overallKinds}`);
    c.ok(!(a.overallKinds || []).includes('infographic'), `overall wizard offers infographic: ${a.overallKinds}`);
    c.ok(!(a.overallCards || []).includes('infographic'), `overall cards include infographic: ${a.overallCards}`);
    c.ok(a.eachScope > 0, 'no Each use case scope');
    c.ok((a.eachKinds || []).includes('infographic'), `Each use case does not offer infographic: ${a.eachKinds}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
