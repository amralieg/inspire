// REQ-141: the Build wizard's "Value at stake" step. Choices and details side by side (no empty right side), aligned radios, a visible description box, a currency choice, defaults that let a person move on.
// Usage: --session <run id> [--uc <use case title>]. Opens Build MVP on one use case, steps Next to the Value at stake step, then walks its decisions with the step's own Next.
import { checks, main } from './rowwalk.mjs';
const START = /^(Re)?build MVP/i;
const STAKE = '[role=dialog]:has([data-money-part])'; // the dialog that holds the money decisions, not the wizard dialog under it
export const spec = {
  id: 'REQ-141', title: 'Build wizard Value at stake: aligned radios, details beside the choices, description box, currency, defaults', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 90000 });
    const btn = a.uc ? page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).last().getByRole('button', { name: START }).first() : page.getByRole('button', { name: START }).first();
    await btn.click();
    const dlg = page.locator('[role=dialog]'); await dlg.waitFor({ state: 'visible', timeout: 30000 });
    for (let k = 0; k < 14 && !(await dlg.locator('[data-money-part]').count()); k++) {
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    // The wizard's last step shows the Value of this use case box; its Calculate value / Edit button opens the Value at stake dialog (MvpValuePanel -> CalculateValueDialog).
    if (!(await page.locator('[data-money-part]').count())) {
      await dlg.locator('[data-mvp-value]').getByRole('button', { name: /Calculate value|^Edit/ }).first().click();
      await page.waitForTimeout(2500);
      // The Calculate value dialog opens on step 1 (Data). The money decisions are the editor of "How the MVP measures it" (MeasureSettings) on that step: open the box, pick Edit.
      const top = page.locator('[role=dialog]').last();
      const box = top.locator('[data-measure-settings]').first();
      if (await box.waitFor({ state: 'attached', timeout: 15000 }).then(() => true, () => false)) {
        await box.evaluate((d) => { d.open = true; }); // role queries skip the content of a closed <details>, so open it first
        await box.getByRole('radiogroup', { name: 'Keep or edit the measure settings' }).getByRole('radio', { name: 'Edit' }).first().click();
        await page.waitForTimeout(2500);
      }
      // Fallback for a build that puts the decisions on a later step: step the dialog's own Next.
      for (let k = 0; k < 6 && !(await page.locator('[data-money-part]').count()); k++) {
        const nx = page.locator('[role=dialog]').last().getByRole('button', { name: /^Next/ }).first();
        if (!(await nx.count())) break;
        for (let w = 0; w < 40 && (await nx.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
        await nx.click(); await page.waitForTimeout(2500);
      }
    }
    await page.locator(STAKE).last().locator('[data-money-part]').first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(6000); // the table profile pre-fills the rule
  },
  async expect(page, a) {
    const c = checks(); const dlg = page.locator(STAKE).last();
    if (!(await c.visible(dlg.locator('[data-money-part]'), 'Value at stake step not reached'))) return c.failures;
    const seen = []; const parts = [];
    for (let k = 0; k < 8; k++) {
      const part = await dlg.locator('[data-money-current] [data-money-part]').first().getAttribute('data-money-part').catch(() => null);
      parts.push(part);
      const g = await dlg.evaluate((d) => {
        const box = (e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
        const cur = d.querySelector('[data-money-current]'); const ch = cur?.querySelector('[data-money-choices]'); const de = cur?.querySelector('[data-money-details]');
        const radios = [...(ch || cur || d).querySelectorAll('input[type=radio]')].filter((e) => e.offsetParent).map((e) => box(e).l);
        const fields = [...(cur || d).querySelectorAll('textarea, input[type=text], input:not([type]), select')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 20).map((e) => ({ tag: e.tagName, label: e.getAttribute('aria-label') || e.name || '', w: box(e).w, h: box(e).h }));
        return { dlg: box(d), cur: cur ? box(cur) : null, ch: ch ? box(ch) : null, de: de ? { ...box(de), text: de.innerText.trim().slice(0, 200) } : null, radios, fields, text: (cur?.innerText || '').replace(/\n+/g, ' / ').slice(0, 400) };
      });
      seen.push({ part, ...g });
      if (g.radios.length > 1) c.ok(Math.max(...g.radios) - Math.min(...g.radios) <= 2, `${part}: radios not left-aligned (${[...new Set(g.radios)].join(',')})`);
      if (g.ch && g.de) { c.ok(g.de.l >= g.ch.r - 4, `${part}: details not beside the choices`); c.ok(g.de.r >= g.dlg.r - 80, `${part}: empty void on the right (details end ${g.de.r}, dialog ${g.dlg.r})`); c.ok(g.de.text.length > 0, `${part}: details panel empty`); }
      const nx = dlg.locator('[data-money-next]'); if (!(await nx.count())) break;
      await nx.first().click(); await page.waitForTimeout(1500);
    }
    const all = seen.map((s) => s.text).join(' | ');
    c.ok(seen.some((s) => s.fields.some((f) => f.tag === 'TEXTAREA' || (f.tag === 'INPUT' && f.w > 60))), 'no visible description/value box in any decision');
    c.ok(/currenc|USD|EUR|AED|[A-Z]{3}\b/.test(all) || seen.some((s) => s.fields.some((f) => /currenc/i.test(f.label))), 'no currency choice in the money decisions');
    c.ok(!/error|something went wrong/i.test(all), 'a money decision shows an error');
    console.log('REQ141 decisions', JSON.stringify(parts), JSON.stringify(seen).slice(0, 3000));
    return c.failures;
  },
};
main(spec, import.meta.url);
