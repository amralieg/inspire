// REQ-AUD-12 (= REQ-594k): the Results page shows what the run saved against consultant cost, and the figure opens to the hours behind it.
// The number on the page is compared with SQL: --uc is count(*) of the run's use cases in __inspire_usecases; --mvps and --docs (optional) are the SQL counts of live MVPs and documents.
// Usage: --session <run id> --uc <SQL use case count> [--mvps N] [--docs N].
import { checks, main } from './rowwalk.mjs';
const num = (s) => Number(String(s).replace(/[^0-9.]/g, '')) || 0;
// A money figure may be compact ($25.5K, $1.2M): scale by the suffix.
export const money = (s) => { const m = String(s).match(/^\s*([\d,]+(?:\.\d+)?)\s*([KkMm]?)/); return m ? num(m[1]) * ({ k: 1e3, m: 1e6 }[m[2].toLowerCase()] || 1) : 0; };
export const spec = {
  id: 'REQ-AUD-12', title: 'Results: discovery effort saved opens to hours that match SQL', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.locator('[data-consultant-saved]').first().waitFor({ state: 'visible', timeout: 45000 });
    await page.locator('[data-consultant-open]').first().click();
    await page.locator('[data-consultant-hours] table').first().waitFor({ state: 'visible', timeout: 15000 });
  },
  async expect(page, a) {
    const c = checks();
    const box = page.locator('[data-consultant-saved]').first();
    const boxText = (await box.innerText()).replace(/\s+/g, ' ');
    const rows = await page.locator('[data-consultant-hours] tbody tr').evaluateAll((l) => l.map((r) => [...r.querySelectorAll('td')].map((td) => (td.querySelector('input')?.value ?? td.innerText).trim())));
    const byLabel = Object.fromEntries(rows.filter((r) => r.length === 4).map((r) => [r[0], { count: num(r[1]), each: num(r[2]), hours: num(r[3]) }]));
    const total = rows.find((r) => r[0] === 'Total');
    const uc = byLabel['Use cases written'], mv = byLabel['MVPs built'], dc = byLabel['Documents written'];
    c.ok(uc && mv && dc, `hours table lacks a row: ${JSON.stringify(rows)}`);
    if (!(uc && mv && dc)) return c.failures;
    c.ok(uc.count === Number(a.uc), `page use cases ${uc.count} != SQL ${a.uc}`);
    if (a.mvps !== undefined) c.ok(mv.count === Number(a.mvps), `page MVPs ${mv.count} != SQL ${a.mvps}`);
    if (a.docs !== undefined) c.ok(dc.count === Number(a.docs), `page documents ${dc.count} != SQL ${a.docs}`);
    for (const r of [uc, mv, dc]) c.ok(r.count * r.each === r.hours, `row hours ${r.hours} != ${r.count} x ${r.each}`);
    const sum = uc.hours + mv.hours + dc.hours;
    c.ok(total && num(total[1]) === sum, `Total ${total && total[1]} != sum ${sum}`);
    const m = boxText.match(/([\d,]+(?:\.\d+)?) hours at \D*([\d,]+(?:\.\d+)?) an hour/);
    c.ok(m && num(m[1]) === sum, `box hours "${m && m[1]}" != table total ${sum}`);
    const amount = boxText.match(/(?:USD|\$|US\$)\s?([\d,]+(?:\.\d+)?\s?[KkMm]?)/);
    c.ok(m && amount && money(amount[1]) === sum * num(m[2]), `box amount ${amount && amount[1]} != ${sum} x ${m && m[2]}`);
    console.log(`PAGE-VALUES uc=${uc.count} mvps=${mv.count} docs=${dc.count} hours=${sum} box="${boxText.slice(0, 160)}"`);
    return c.failures;
  },
};
main(spec, import.meta.url);
