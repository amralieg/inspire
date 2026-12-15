// walkhighB: live walk of a generated App. R01 C72-GENAPP-NODECISION: a record card has a decision action and it works.
// R02 C66-C47004-CHIP: every Genie suggestion chip answers and none is refused as off topic.
// Usage: --genapp URL [--dry-facts]. The walk token must be allowed on the generated App. One screenshot per row and viewport, facts in facts_<viewport>.json.
import { args, launch, openContext, mark, since, settle, results, VIEWPORTS } from './walklib.mjs';
import { writeFileSync } from 'node:fs';
const a = args();
if (!a.genapp) throw new Error('--genapp required');
const base = a.genapp.replace(/\/$/, '');
const out = a.out || '.';
const res = results(out, { walk: 'walkhighB', title: 'Generated App: record-card decision and suggestion chips' });
const browser = await launch();
const REFUSED = /off[- ]?topic|outside (the )?scope|can(no|')t help with that|only (answer|help) (questions )?about/i;
for (const viewport of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport });
  const facts = { viewport, size: VIEWPORTS[viewport] };
  await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  facts.home = { url: page.url(), title: await page.title(), buttons: (await page.locator('button, a[href]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 60) };
  facts.asset = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).slice(0, 4));
  // R01: open the first record card and look for a decision action.
  let m = mark(log); const r1 = { id: `C72-GENAPP-NODECISION_${viewport}`, viewport, failures: [] };
  try {
    const rec = page.locator('[data-record]').first();
    if (!(await rec.count())) { const nav = page.getByRole('link', { name: /record|work|list|queue/i }).first(); if (await nav.count()) { await nav.click(); await settle(page, 3000); } }
    await page.locator('[data-record]').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-record]').first().click(); await settle(page, 2000);
    const decide = page.getByRole('button', { name: /mark done|not an issue|could not fix|resolve|accept/i });
    facts.cardButtons = (await page.getByRole('button').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 60);
    if (!(await decide.count())) r1.failures.push('no decision action on the record card');
    else {
      const label = (await decide.first().innerText()).replace(/\s+/g, ' ').trim();
      facts.decision = label; await decide.first().click(); await settle(page, 2500);
      const confirm = page.getByRole('button', { name: /^(confirm|yes|save|ok|done)$/i }); if (await confirm.count()) { await confirm.first().click(); await settle(page, 2500); }
      facts.afterDecision = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400);
    }
  } catch (e) { r1.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
  await page.screenshot({ path: `${out}/shots/C72-GENAPP-NODECISION_${viewport}.png`, fullPage: false });
  Object.assign(r1, { since: since(log, m) }); res.rows.push(r1);
  // R02: open Genie and click every suggestion chip.
  m = mark(log); const r2 = { id: `C66-C47004-CHIP_${viewport}`, viewport, failures: [], chips: [] };
  try {
    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    const open = page.getByRole('button', { name: /ask genie|genie/i }).first(); if (await open.count()) { await open.click(); await settle(page, 1500); }
    const n = await page.locator('button.sugg').count(); facts.chipCount = n;
    if (!n) r2.failures.push('no suggestion chip is shown');
    for (let i = 0; i < n; i++) {
      const chip = page.locator('button.sugg').nth(i); const q = (await chip.innerText()).trim();
      const before = await page.locator('body').innerText();
      await chip.click();
      await page.waitForFunction((b) => document.body.innerText.length > b.length + 20, before, { timeout: 90000 }).catch(() => {});
      await settle(page, 4000);
      const after = await page.locator('body').innerText(); const added = after.slice(before.length > after.length ? 0 : 0);
      const refused = REFUSED.test(after.replace(before, ''));
      r2.chips.push({ q, refused, grew: after.length > before.length });
      if (refused) r2.failures.push(`chip refused: ${q}`);
      if (after.length <= before.length) r2.failures.push(`chip got no answer: ${q}`);
      if (i + 1 < n && !(await page.locator('button.sugg').nth(i + 1).count())) { await page.goto(base + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000); const o = page.getByRole('button', { name: /ask genie|genie/i }).first(); if (await o.count()) { await o.click(); await settle(page, 1500); } }
    }
  } catch (e) { r2.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
  await page.screenshot({ path: `${out}/shots/C66-C47004-CHIP_${viewport}.png`, fullPage: false });
  Object.assign(r2, { since: since(log, m) }); res.rows.push(r2);
  facts.errors = { consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses };
  writeFileSync(`${out}/facts_${viewport}.json`, JSON.stringify(facts, null, 1));
}
for (const r of res.rows) { const s = r.since || {}; r.rag = !r.failures.length && !s.consoleErrors?.length && !s.pageErrors?.length && !s.badResponses?.length ? 'PASS' : 'FAIL'; console.log(r.id, r.rag, r.failures.join('; ')); }
res.save(); await browser.close();
