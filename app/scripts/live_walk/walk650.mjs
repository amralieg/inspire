// REQ-650: Value wizard Terms page: the Revenue ramp card and the Y1-Y3 card are one height and the ramp line spans its card (>= 80%).
// Usage: --session <finished run id> [--uc <use case title>]. Read only (the dialog is closed without saving).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT, rowOfUc } from './walkpick.mjs';
// The value box button of the row (never the use case title's own Edit pencil, which opens the title editor and is covered by the drawer).
export const VALUE_BUTTON = /^(Calculate value|Edit value)/;
export const spec = {
  id: 'REQ-650', title: 'Value wizard Terms page: Revenue ramp and Y1-Y3 cards one height, ramp line spans its card', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const scope = a.uc ? rowOfUc(page, a.uc) : page;
    await scope.getByRole('button', { name: VALUE_BUTTON }).first().click({ timeout: 30000 });
    const d = page.locator('[role=dialog]');
    await d.waitFor({ timeout: 20000 });
    const recalc = page.getByRole('button', { name: 'Recalculate' });
    if (await recalc.count()) await recalc.first().click();
    for (let i = 0; i < 24; i += 1) {
      await d.locator('[data-wizard-page], [role=alert]').first().waitFor({ timeout: 30000 });
      if (await d.locator('[data-wizard-page="terms"]').count()) break;
      const prev = await d.locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
      await d.getByRole('button', { name: 'Next', exact: true }).click();
      await page.waitForFunction((p) => { const el = document.querySelector('[role=dialog] [data-wizard-page]'); return document.querySelector('[role=dialog] [role=alert]') || (el && el.getAttribute('data-wizard-page') !== p); }, prev, { timeout: 30000 }).catch(() => {});
    }
    await d.locator('[data-preview-state="ready"]').waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    if (!(await c.visible(d.locator('[data-wizard-page="terms"]'), 'Terms page not reached'))) return c.failures;
    const m = await d.locator('[data-value-charts]').evaluate((root) => {
      const ramp = root.querySelector('[data-chart-kind="ramp_curve"]'); const proj = root.querySelector('[data-chart-kind="projection_bars"]');
      if (!ramp || !proj) return null;
      const path = ramp.querySelector('path[data-curve]').getBoundingClientRect(); const card = ramp.getBoundingClientRect();
      return { rampH: card.height, projH: proj.getBoundingClientRect().height, span: path.width / card.width };
    }).catch(() => null);
    if (!m) {
      const seen = await d.locator('[data-value-charts]').evaluate((root) => ({ kinds: [...root.querySelectorAll('[data-chart-kind]')].map((e) => e.getAttribute('data-chart-kind')), curves: root.querySelectorAll('path[data-curve]').length, head: (document.querySelector('[role=dialog] h2, [role=dialog] h3') || {}).textContent })).catch((e) => ({ err: String(e).slice(0, 120) }));
      console.log(`DIAG650 ${JSON.stringify(seen)} charts=${await d.locator('[data-value-charts]').count()}`);
    }
    if (!c.ok(m, 'ramp_curve and projection_bars not both rendered on the Terms page')) return c.failures;
    console.log(`measured rampH=${Math.round(m.rampH)} projH=${Math.round(m.projH)} span=${Math.round(m.span * 100)}%`);
    c.ok(Math.abs(m.rampH - m.projH) <= 4, `ramp card ${Math.round(m.rampH)}px vs Y1-Y3 card ${Math.round(m.projH)}px`);
    c.ok(m.span >= 0.8, `ramp line spans ${Math.round(m.span * 100)}% of its card, want >= 80%`);
    return c.failures;
  },
};
main(spec, import.meta.url);
