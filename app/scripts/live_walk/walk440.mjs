// REQ-440 (with REQ-457): the use case value inside the Build MVP wizard. Today the value panel sits on the last step ("Review & build"), not a separate Measure step:
// a box with the saved value (calculated / estimated / measured / no data) and Edit, or Calculate value when none; Keep, Calculate now and Skip are gone (REQ-457).
// The amount shown is compared with the same use case's amount in the GET /api/inspire/value/totals response the page itself read.
// Usage: --session <run id> [--uc <title>]. Walks 1440x900 and 1280x800.
import { checks, main } from './rowwalk.mjs';

const compact = (n) => {
  const x = Math.abs(n);
  const f = (v, s) => `$${(Math.round(v * 10) / 10).toString().replace(/\.0$/, '')}${s}`;
  return x >= 1e9 ? f(n / 1e9, 'B') : x >= 1e6 ? f(n / 1e6, 'M') : x >= 1e3 ? f(n / 1e3, 'K') : `$${Math.round(n)}`;
};
const DIALOG = /^Calculating Value at Stake for /;

export const spec = {
  id: 'REQ-440', title: 'Build MVP wizard shows the use case value box (calculated, edit, calculate, measured), same number as the totals API', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const totals = [];
    page.on('response', async (r) => { if (/\/api\/inspire\/value\/totals/.test(r.url()) && r.ok()) totals.push(await r.json().catch(() => null)); });
    a.totals = totals;
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    const btn = a.uc
      ? page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).last().getByRole('button', { name: /^(Re)?build MVP/i }).first()
      : page.getByRole('button', { name: /^(Re)?build MVP/i }).first();
    await btn.click();
    const dlg = page.locator('[role=dialog]:visible').last();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const panel = page.locator('[data-mvp-value]');
    for (let k = 0; k < 14 && !(await panel.count()); k++) {
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {}); await page.waitForTimeout(1000); }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    await panel.first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(3000);
    a.state = await panel.locator('[data-value-box]').first().getAttribute('data-value-box-state').catch(() => null);
    a.amount = await panel.locator('[data-value-amount]').first().innerText().then((t) => t.trim(), () => null);
    a.panelText = (await panel.first().innerText()).replace(/\s+/g, ' ').slice(0, 300);
    a.buttons = await panel.getByRole('button').allInnerTexts();
    a.overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    a.header = (await page.locator('[data-wizard-header] [aria-current="step"]').first().innerText().catch(() => '')).trim();
    if (a.buttons.some((b) => /^Calculate value/.test(b))) {
      await panel.locator('[data-value-calculate]').first().click();
      a.dialog = await page.getByRole('dialog', { name: DIALOG }).waitFor({ timeout: 20000 }).then(() => true, () => false);
    } else if (a.buttons.includes('Edit')) {
      await panel.getByRole('button', { name: 'Edit', exact: true }).click();
      a.dialog = await page.getByRole('dialog', { name: DIALOG }).waitFor({ timeout: 20000 }).then(() => true, () => false);
    } else a.dialog = a.state === 'measured' || a.state === 'no_data'; // those two states offer no button by design
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.state, `no [data-value-box] state on the wizard's value panel; panel text: ${a.panelText}`);
    // The value panel lives on the summary step, labelled "Review & build" in Advanced and "Build" in the Standard flow (implementWizard.js:143).
    c.ok(/^(\d+\.\s*)?(Review & build|Build)$/i.test(a.header), `wizard header step is "${a.header}", not Review & build / Build`);
    c.ok(!a.buttons.some((b) => /^(Keep|Calculate now|Skip)/.test(b)), `removed buttons are back: ${a.buttons.join(' | ')}`);
    c.ok(a.dialog, `Edit / Calculate value did not open the "Calculating Value at Stake for" dialog; buttons: ${a.buttons.join(' | ')}`);
    c.ok(a.overflow <= 0, `sideways scroll of ${a.overflow}px`);
    if (['calculated', 'estimated', 'measured'].includes(a.state)) {
      const last = a.totals.filter(Boolean).at(-1); const ucs = last?.use_cases || {};
      const hit = Object.entries(ucs).filter(([, e]) => e.status === a.state && e.amount != null && compact(e.amount) === a.amount);
      c.ok(hit.length, `amount ${a.amount} (${a.state}) matches no use case in the page's totals response: ${Object.entries(ucs).slice(0, 6).map(([k, e]) => `${k}:${e.status}:${e.amount}`).join(' ')}`);
      a.matched = hit.map(([k]) => k).join(',');
    }
    console.log(`REQ440 state=${a.state} amount=${a.amount} matched=${a.matched || '-'} buttons=${a.buttons.join('|')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
