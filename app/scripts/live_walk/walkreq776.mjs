// REQ-776: Calculate value wizard on a real discovered session. Sliders show with no fold on the market page, and Edit on a formula box lands on the step that made it.
// Usage: --session <id> [--uc <use case title>]. Rows: REQ-776 at 1440x900 (desktop) and 1280x800 (laptop).
import { checks, main } from './rowwalk.mjs';
const UC_SELECT = /^Select /;
export const spec = {
  id: 'REQ-776', title: 'Calculate value wizard: sliders visible, Edit on a formula box lands on its step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const dlg = page.locator('[role=dialog]');
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 90000 });
    const titles = (await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, '')))).filter((x) => x !== 'all');
    const uc = a.uc || titles[0];
    this.uc = uc;
    const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
    await row.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const rc = dlg.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    // walk Next page by page; on every page record the marker, the sliders and the formula bar
    this.pages = []; this.sliders = []; this.bars = [];
    for (let k = 0; k < 14; k++) {
      const marker = await dlg.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
      this.pages.push(marker);
      this.bars.push(await dlg.locator('[data-value-formula-bar]').count());
      for (const s of await dlg.getByRole('slider').all()) this.sliders.push({ page: marker, visible: await s.isVisible(), folded: await s.evaluate((el) => !!el.closest('details')) });
      if (marker === 'story:draft' || marker === 'terms') break;
      const n = dlg.getByRole('button', { name: 'Next', exact: true });
      for (let w = 0; w < 60 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.click(); await page.waitForTimeout(2500);
    }
    // from the story page: Edit on each formula box, record the step it lands on, Back
    this.edits = [];
    const story = dlg.locator('[data-wizard-page="story:draft"]');
    if (await story.count()) {
      const ids = await dlg.locator('[data-formula-box]').evaluateAll((l) => l.map((x) => x.getAttribute('data-formula-box')));
      for (const id of ids) {
        const edit = dlg.locator(`[data-formula-box="${id}"] [data-formula-edit]`);
        if (!(await edit.count())) { this.edits.push({ id, edit: false }); continue; }
        await edit.first().click(); await page.waitForTimeout(2000);
        const landed = await dlg.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
        const focused = await page.evaluate(() => document.activeElement?.tagName);
        this.edits.push({ id, edit: true, landed, focused });
        await dlg.getByRole('button', { name: 'Back', exact: true }).click().catch(() => {}); await page.waitForTimeout(1500);
        this.backOnStory = await story.count();
      }
    }
    console.log('PAGES', JSON.stringify(this.pages), 'SLIDERS', JSON.stringify(this.sliders), 'EDITS', JSON.stringify(this.edits), 'UC', uc);
  },
  async expect() {
    const c = checks();
    if (!c.ok(this.pages.length > 1, `the wizard never advanced: ${JSON.stringify(this.pages)}`)) return c.failures;
    c.ok(this.sliders.length > 0, 'no slider on any page (market page absent or sliders hidden)');
    c.ok(this.sliders.every((s) => s.visible && !s.folded), `a slider is hidden or inside a fold: ${JSON.stringify(this.sliders.filter((s) => !s.visible || s.folded))}`);
    c.ok(this.pages.includes('story:draft'), `never reached the story page: ${JSON.stringify(this.pages)}`);
    c.ok(this.bars.every((b) => b === 1), `the formula bar is not shown exactly once on every page: ${JSON.stringify(this.bars)}`);
    c.ok(this.edits.length > 0, 'no formula box on the story page');
    c.ok(this.edits.some((e) => e.edit), 'no formula box offers Edit');
    for (const e of this.edits.filter((x) => x.edit)) c.ok(e.landed && e.landed !== 'story:draft', `Edit on ${e.id} stayed on ${e.landed}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
