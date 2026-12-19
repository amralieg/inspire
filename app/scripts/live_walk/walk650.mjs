// REQ-650: the value wizard revenue ramp and Y1-Y3 cards fill the dialog width with no empty right half (Amr: "massiv void to the right").
// Read only. Usage: --session <session id> [--uc <use case title>]. Visits every page; on the page that draws the charts, the ramp and Y1-Y3 cards must be one height, the ramp line must span its card, and the charts must span the dialog body.
import { checks, main } from './rowwalk.mjs';
import { openValueDialog, eachPage } from './walkValueDialog.mjs';
export const spec = {
  id: 'REQ-650', title: 'Value wizard: ramp and Y1-Y3 cards fill the dialog width', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const d = await openValueDialog(page, a); a.charts = [];
    await eachPage(page, d, async (dd, name) => {
      const m = await dd.evaluate((root) => {
        const c = root.querySelector('[data-value-charts]'); if (!c) return null;
        const ramp = c.querySelector('[data-chart-kind="ramp_curve"]'); const proj = c.querySelector('[data-chart-kind="projection_bars"]');
        const body = (root.querySelector('[data-wizard-body]') || root).getBoundingClientRect(); const cb = c.getBoundingClientRect();
        if (!ramp || !proj) return { both: false };
        const path = ramp.querySelector('path[data-curve]'); const card = ramp.getBoundingClientRect();
        return { both: true, rampH: card.height, projH: proj.getBoundingClientRect().height, span: path ? path.getBoundingClientRect().width / card.width : 0, fill: cb.width / body.width, rightGap: body.right - Math.max(...[...c.querySelectorAll('[data-chart-kind]')].map((e) => e.getBoundingClientRect().right)) };
      });
      if (m) { a.charts.push({ name, ...m }); await page.screenshot({ path: `${a.out}/shots/REQ-650_${name.replace(/\W+/g, '_')}_${page.viewportSize().width}.png` }).catch(() => {}); }
    });
  },
  async expect(page, a) {
    const c = checks(); const seen = (a.charts || []).filter((m) => m.both);
    c.ok(seen.length >= 1, `no page drew both the ramp and the Y1-Y3 cards: ${JSON.stringify(a.charts)}`);
    for (const m of seen) {
      c.ok(Math.abs(m.rampH - m.projH) <= 4, `${m.name}: ramp card ${Math.round(m.rampH)}px vs Y1-Y3 card ${Math.round(m.projH)}px`);
      c.ok(m.span >= 0.8, `${m.name}: ramp line spans ${Math.round(m.span * 100)}% of its card, want >= 80%`);
      c.ok(m.fill >= 0.9, `${m.name}: charts fill ${Math.round(m.fill * 100)}% of the dialog body width, want >= 90%`);
      c.ok(m.rightGap <= 48, `${m.name}: ${Math.round(m.rightGap)}px empty on the right of the cards, want <= 48`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
