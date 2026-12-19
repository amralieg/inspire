// wb45: live-walk proof of REQ-594e, REQ-594k, REQ-595a on a finished Discover run. One row per run: --row 594e|594k|595a --session <run id>.
// 594k: --uc N (use case count from SQL) [--mvps M --docs D]: the Review header card must read hours = 6*N + 80*M + 16*D at 250 an hour, the same number as SQL.
// 595a: --values v1,v2,... (the Value a year figures from SQL, in any order): the Value header sorts high to low then low to high, the list shows exactly those figures.
// 594e: the value dialog's accept tick box sits below the terms text, and Accept and save stays disabled until it is ticked.
import { checks, main } from './rowwalk.mjs';

const row = process.argv[process.argv.indexOf('--row') + 1];
const money = (t) => { const m = /\$\s?([\d.,]+)\s*([KMB])?/i.exec(t || ''); if (!m) return null; const v = Number(m[1].replace(/,/g, '')); return v * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1); };

const specs = {
  '594k': {
    id: 'REQ-594k', title: 'Review header: Discovery effort saved equals consultant hours from the SQL counts', needs: ['session', 'uc'],
    route: (a) => `/#/review/${a.session}`,
    async steps(page) { await page.locator('[data-consultant-saved]').first().waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(3000); },
    async expect(page, a) {
      const c = checks();
      const card = page.locator('[data-consultant-saved]').first();
      const t = (await card.innerText()).replace(/\s+/g, ' ');
      const hours = Number((/(\d[\d,]*) hours at/.exec(t) || [])[1]?.replace(/,/g, ''));
      const want = 6 * Number(a.uc) + 80 * Number(a.mvps || 0) + 16 * Number(a.docs ?? 1);
      c.ok(hours === want, `card says ${hours} hours, SQL counts give ${want} (uc ${a.uc}, mvps ${a.mvps || 0}, docs ${a.docs ?? 1}); card: ${t.slice(0, 160)}`);
      const amt = money(await card.locator('[data-consultant-open]').first().innerText());
      c.ok(amt !== null && Math.abs(amt - want * 250) <= want * 250 * 0.06, `amount ${amt} is not about ${want * 250}`);
      await card.locator('[data-consultant-open]').first().click();
      await c.visible(page.locator('[data-consultant-hours]'), 'clicking the figure did not open the hours table');
      return c.failures;
    },
  },
  '595a': {
    id: 'REQ-595a', title: 'Review list sorts by Value a year; list figures equal SQL', needs: ['session', 'values'],
    route: (a) => `/#/review/${a.session}`,
    async steps(page) { await page.locator('[data-sort-head="value"]').first().waitFor({ state: 'visible', timeout: 60000 }); },
    async expect(page, a) {
      const c = checks();
      const read = async () => (await page.locator('[data-use-case-row]').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' '))));
      const head = page.locator('[data-sort-head="value"]').first();
      const order = [];
      for (let i = 0; i < 2; i++) { await head.click(); await page.waitForTimeout(1200); order.push({ aria: await head.getAttribute('aria-sort'), rows: await read() }); }
      const want = a.values.split(',').map(Number).filter((x) => x > 0).sort((x, y) => y - x);
      const shown = (rows) => rows.map((r) => { const m = [...r.matchAll(/\$\s?[\d.,]+\s*[KMB]?/g)].map((x) => money(x[0])).filter((x) => x); return m.length ? m[m.length - 1] : null; });
      for (const o of order) {
        const v = shown(o.rows).filter((x) => x !== null);
        const asc = o.aria === 'ascending';
        const sorted = [...v].sort((x, y) => (asc ? x - y : y - x));
        c.ok(v.length > 1 && v.every((x, i) => x === sorted[i]), `aria-sort ${o.aria}: figures not in order: ${v.slice(0, 8).join(',')}`);
        // SQL figures are exact; the page rounds to 3 significant figures (K/M), so compare within 1%
        c.ok(v.length === want.length && v.every((x) => want.some((w) => Math.abs(w - x) <= w * 0.01 + 1)), `page figures ${v.slice(0, 8).join(',')} differ from SQL ${want.slice(0, 8).join(',')}`);
        const last = shown(o.rows); const firstNull = last.indexOf(null); c.ok(firstNull < 0 || last.slice(firstNull).every((x) => x === null), 'a use case without a value is not last');
      }
      return c.failures;
    },
  },
  '594e': {
    id: 'REQ-594e', title: 'Value dialog: terms tick box below the text, Accept and save needs the tick', needs: ['session'],
    route: (a) => `/#/review/${a.session}`,
    async steps(page) {
      await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
      await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
      const dlg = page.locator('[role=dialog]'); await dlg.waitFor({ state: 'visible' });
      const rc = dlg.getByRole('button', { name: /^Recalculate$/ }); if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
      for (let k = 0; k < 14 && !(await dlg.locator('[data-value-accept]').count()); k++) {
        const n = dlg.getByRole('button', { name: /^Next/ }).first();
        for (let w = 0; w < 60 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
        await n.click(); await page.waitForTimeout(2500);
      }
    },
    async expect(page) {
      const c = checks();
      const dlg = page.locator('[role=dialog]');
      const tick = dlg.locator('[data-value-accept]').first();
      if (!(await c.visible(tick, 'no accept tick box reached'))) return c.failures;
      const acc = dlg.getByRole('button', { name: /^Accept and save$/ });
      const tb = await tick.boundingBox();
      const textBoxes = await dlg.locator('p, li, dd, div').evaluateAll((l) => l.filter((e) => e.children.length === 0 && e.innerText.trim().length > 60).map((e) => { const r = e.getBoundingClientRect(); return { bottom: r.bottom, top: r.top }; }));
      c.ok(textBoxes.length > 0 && textBoxes.every((b) => b.top < tb.y), 'tick box is not below every text block of the step');
      c.ok(await acc.isDisabled(), 'Accept and save is enabled before the tick');
      await tick.check(); await page.waitForTimeout(500);
      c.ok(await acc.isEnabled(), 'Accept and save stays disabled after the tick');
      return c.failures;
    },
  },
};
export const spec = specs[row] || { id: 'wb45', title: 'unknown row', needs: [], route: () => '/', async expect() { return [`--row must be one of ${Object.keys(specs)}`]; } };
main(spec, import.meta.url);
