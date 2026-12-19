// REQ-771..774 live walk (c104w65): value box Edit panel, value wizard steps, formula bar on every step, Public data / Marketplace on the market step.
// Usage: --session <run id with value use cases> [--uc <use case title>] [--nth <k>: k-th Calculate/Edit value button; the market step shows only when the plan has economic factors]. Read only: never presses Accept and save. One screenshot per row and viewport: <REQ>_<vp>.png.
import { UC_SELECT } from './walkpick.mjs';
const lib = await import('./walklib.mjs');
const a = lib.args(process.argv.slice(2));
if (!a.session) throw new Error('--session required');
const txt = async (l) => (await l.first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
const res = lib.results(a.out, { walk: 'c104w65', title: 'REQ-771..774 value Edit panel, wizard, formula bar, public data' });
const browser = await lib.launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const rows = { 'REQ-771': [], 'REQ-772': [], 'REQ-773': [], 'REQ-774': [] };
  const shot = async (req) => { await page.screenshot({ path: `${a.out}/shots/${req}_${viewport}.png` }).catch(() => {}); };
  const bad = (req, why) => rows[req].push(why);
  try {
    await page.goto(lib.APP + `/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 3000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).nth(Number(a.nth || 0)).click({ timeout: 20000 });
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    // REQ-771: Edit value offers Keep / Let me add manually / Recalculate.
    const edit = (await d.getByRole('button', { name: /^Keep/ }).count()) > 0;
    if (edit) {
      for (const n of [/^Keep/, /add manually/i, /^Recalculate$/]) if (!(await d.getByRole('button', { name: n }).count())) bad('REQ-771', `Edit panel lacks button ${n}`);
    } else bad('REQ-771', 'use case has no value yet: Edit panel not reachable (pick --uc with a value)');
    await shot('REQ-771');
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click({ timeout: 10000 }); await page.waitForTimeout(3000); }
    // Walk every wizard step; at each, the formula bar must be present and under the title (REQ-773).
    const seen = [];
    for (let i = 0; i < 14; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = await txt(d.locator('ol[aria-label="Steps"] li[aria-current="step"]')).then((t) => t.replace(/^[✓\d\s]+/, '').trim());
      const bar = d.locator('[data-value-formula-bar]');
      const barBox = await bar.first().boundingBox().catch(() => null);
      const dBox = await d.first().boundingBox().catch(() => null);
      seen.push({ name, bar: await bar.count(), top: barBox && dBox ? Math.round(barBox.y - dBox.y) : null, h: dBox?.height });
      if (/market|public/i.test(name)) {
        // REQ-774: with economic factors the offer page links to the Public data sources card; open it, read it, go back.
        const seeSources = d.getByRole('button', { name: /See the public data sources/i });
        if (await seeSources.count()) { await seeSources.click({ timeout: 10000 }); await d.locator('[data-macro-source-row]').first().waitFor({ timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500); }
        const body = (await d.innerText()).replace(/\s+/g, ' ');
        const srcRows = await d.locator('[data-macro-source-row]').count();
        const mkt = (await d.locator('[data-marketplace-listing],[data-marketplace-none],[data-marketplace-read]').count()) + (/marketplace/i.test(body) ? 1 : 0);
        if (!srcRows) bad('REQ-774', 'no [data-macro-source-row] on the market step');
        if (!/delta|table/i.test(body)) bad('REQ-774', 'market step does not name the Delta table');
        if (!mkt) bad('REQ-774', 'no Marketplace path on the market step');
        console.log(`REQ774 sources=${srcRows} marketplace=${mkt}`);
        await shot('REQ-774');
        const backBtn = d.locator('[data-wizard-page="macro:sources"]').getByRole('button', { name: /^Back$/ });
        if (await backBtn.count()) await backBtn.click({ timeout: 10000 });
      }
      if (/story/i.test(name)) await shot('REQ-773');
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && (await next.isDisabled()); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
    console.log('STEPS ' + JSON.stringify(seen));
    const names = seen.map((s) => s.name);
    for (const n of ['Data', 'Kinds', 'Value story', 'Terms and accept']) if (!names.includes(n)) bad('REQ-772', `step "${n}" never reached; saw ${names.join(' > ')}`);
    if (seen.length < 5) bad('REQ-772', `only ${seen.length} steps`);
    await shot('REQ-772');
    for (const s of seen) {
      if (!s.bar) bad('REQ-773', `no formula bar on step "${s.name}"`);
      else if (s.top !== null && s.h && s.top > s.h / 2) bad('REQ-773', `formula bar not near the top on "${s.name}" (y=${s.top} of ${s.h})`);
    }
    if (!seen.length) bad('REQ-773', 'no steps seen');
    if (!seen.some((s) => /story/i.test(s.name) && s.bar)) bad('REQ-773', 'no formula bar on the story');
    if (!seen.some((s) => /market|public/i.test(s.name))) bad('REQ-774', 'market/public data step never reached');
  } catch (e) { for (const k of Object.keys(rows)) bad(k, `harness: ${String(e.message).split('\n')[0].slice(0, 250)}`); }
  for (const [req, f] of Object.entries(rows)) {
    const rag = !f.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    if (rag !== 'PASS') red++;
    res.rows.push({ id: `${req}_${viewport}`, viewport, failures: f, shot: `shots/${req}_${viewport}.png`, rag, ...log });
    console.log(`${rag} ${req}_${viewport} failures=${f.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
  }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
