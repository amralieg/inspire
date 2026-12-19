// REQ-594k and REQ-595a live walk on a finished run (c104w99). Usage: --session <id of a finished Discover run>.
// 595a: the Review list opens on "Value a year", highest first (aria-sort descending), rows with no value last; one click flips it to ascending, still no value last.
// 594k: the run header shows "Discovery effort saved · this run" with hours and rate; the figure opens the hours table; the same editor is in Settings.
// One screenshot per row and viewport: <REQ>_<viewport>.png. PASS only with no console error, page error or 4xx/5xx.
import { dlg, stepThrough } from './walkpick.mjs';
import { args, launch, openContext, results, mark, since, settle, APP } from './walklib.mjs';

const a = args();
const out = a.out;
if (!a.session) throw new Error('--session required');
const res = results(out, { walk: 'c104w99-594k-595a', session: a.session });
const browser = await launch();
let red = 0;
const MULT = { k: 1e3, m: 1e6, b: 1e9 };
// "$1.2M a year" / "USD 340K" / "1,200" -> number; text without a figure -> null
const amountOf = (t) => { const m = /(\d[\d,]*(?:\.\d+)?)\s*([kKmMbB])?/.exec(t || ''); return m ? Number(m[1].replace(/,/g, '')) * (MULT[(m[2] || '').toLowerCase()] || 1) : null; };

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const open = async () => {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 4000);
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 90000 });
    await settle(page, 2000);
  };
  const row = async (req, title, fn) => {
    const m = mark(log);
    const r = { id: `${req}_${viewport}`, req, viewport, title, failures: [] };
    try { await fn(r); } catch (e) { r.failures.push(`step: ${String(e.message).split('\n')[0].slice(0, 250)}`); }
    r.shot = `shots/${req}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, since(log, m));
    r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    if (r.rag !== 'PASS') red++;
    res.rows.push(r); res.save();
    console.log(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} console=${r.consoleErrors.length} page=${r.pageErrors.length} bad=${r.badResponses.join(',')}`);
  };
  // the value text of each visible row, in page order
  const valuesOf = () => page.locator('[data-use-case-row]').evaluateAll((rows) => rows.map((r) => {
    const t = (r.innerText || '').replace(/\s+/g, ' ');
    const m = /(?:USD|\$)\s?[\d,.]+\s?[kKmMbB]?/.exec(t);
    return m ? m[0] : null;
  }));
  const ordered = (vals, sign) => {
    const nums = vals.map((v) => (v == null ? null : amountOf(v)));
    const firstNull = nums.indexOf(null);
    const tail = firstNull < 0 ? [] : nums.slice(firstNull);
    const head = firstNull < 0 ? nums : nums.slice(0, firstNull);
    const nullsLast = tail.every((x) => x == null);
    const sorted = head.every((x, i) => i === 0 || sign * (x - head[i - 1]) >= 0);
    return { nullsLast, sorted, n: nums.length, withValue: head.length };
  };

  // a fresh Discover run leaves rows with no saved value: save a value on up to three rows (Calculate value, accept and save) so the order can be proven
  const seedValues = async () => {
    for (let i = 0; i < 3; i++) {
      const calc = page.getByRole('button', { name: /^Calculate value/ });
      if (!(await calc.count())) break;
      await calc.first().click(); await dlg(page).waitFor({ state: 'visible', timeout: 20000 });
      const acc = await stepThrough(page, /^Accept and save$/, { tick: true });
      await acc.click();
      await dlg(page).getByRole('button', { name: /^Close$/ }).waitFor({ timeout: 120000 });
      await dlg(page).getByRole('button', { name: /^Close$/ }).click(); await settle(page, 1500);
    }
  };

  await open(); await seedValues(); await open();
  await row('REQ-595a', 'Review list sorts by value a year, highest first, no value last; a click flips it', async (r) => {
    const head = page.locator('[data-sort-head="value"]').first();
    await head.waitFor({ state: 'visible', timeout: 30000 });
    r.ariaSortOpen = await head.getAttribute('aria-sort');
    if (r.ariaSortOpen !== 'descending') r.failures.push(`Value a year opens ${r.ariaSortOpen}, not descending`);
    r.valuesDesc = await valuesOf();
    const d = ordered(r.valuesDesc, -1);
    r.desc = d;
    if (!d.sorted) r.failures.push(`not highest first: ${r.valuesDesc.join(' | ')}`);
    if (!d.nullsLast) r.failures.push('a row with no value sits above a row with a value');
    if (d.withValue < 2) r.failures.push(`only ${d.withValue} rows carry a value, order cannot be proven`);
    await head.click(); await settle(page, 1500);
    r.ariaSortClicked = await head.getAttribute('aria-sort');
    if (r.ariaSortClicked !== 'ascending') r.failures.push(`after a click aria-sort is ${r.ariaSortClicked}, not ascending`);
    r.valuesAsc = await valuesOf();
    const u = ordered(r.valuesAsc, 1);
    r.asc = u;
    if (!u.sorted) r.failures.push(`not lowest first: ${r.valuesAsc.join(' | ')}`);
    if (!u.nullsLast) r.failures.push('ascending: a row with no value is not last');
    await head.click(); await settle(page, 800); // leave the list as it opened
  });

  await row('REQ-594k', 'Run header shows Discovery effort saved with hours and rate; the figure opens the hours', async (r) => {
    await open();
    const card = page.locator('[data-consultant-saved]').first();
    await card.waitFor({ state: 'visible', timeout: 60000 });
    r.card = (await card.innerText()).replace(/\s+/g, ' ').slice(0, 300);
    if (!/Discovery effort saved/i.test(r.card)) r.failures.push(`card text: ${r.card}`);
    if (!/\d[\d,]* hours at/.test(r.card)) r.failures.push(`card shows no hours at a rate: ${r.card}`);
    await page.locator('[data-consultant-open]').first().click(); await settle(page, 1200);
    const table = page.locator('[data-consultant-hours]').first();
    await table.waitFor({ state: 'visible', timeout: 15000 });
    r.hoursTable = (await table.innerText()).replace(/\s+/g, ' ').slice(0, 400);
    for (const w of ['Use cases written', 'MVPs built', 'Documents written', 'Total']) if (!r.hoursTable.includes(w)) r.failures.push(`hours table lacks "${w}"`);
    if (!(await page.getByLabel('Rate per hour').count())) r.failures.push('no Rate per hour input');
  });
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
