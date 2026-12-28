// c113f3r2: REQ-009 (Build MVP wizard, Advanced: "What to deliver" and "Where it lives" are separate steps, deliver first). Also records any link to a generated App (REQ-011, REQ-012 need one).
// Opens finished runs from #/runs until one offers Build MVP; never presses Build/Launch.
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
import { servedAssets } from './rowwalk.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'c113f3r2' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport });
  const row = { id: `REQ-009_${viewport}`, viewport, failures: [], notes: [] };
  try {
    await page.goto(process.env.WALK_APP + '/#/runs', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.served = await servedAssets(page);
    const n = await page.getByRole('button', { name: /^Open$/ }).count(); row.notes.push(`open buttons ${n}`);
    let found = false;
    for (let i = 0; i < Math.min(n, 12) && !found; i++) {
      await page.goto(process.env.WALK_APP + '/#/runs', { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
      await page.getByRole('button', { name: /^Open$/ }).nth(i).click().catch(() => {}); await settle(page, 4000);
      const url = page.url(); const b = page.getByRole('button', { name: /Build MVP/ });
      row.notes.push(`#${i} ${url.replace(/^.*#/, '#')} buildMVP=${await b.count()}`);
      row.appLinks = [...(row.appLinks || []), ...(await page.locator('a[href*="databricksapps.com"]').evaluateAll((l) => l.map((e) => e.href)).catch(() => []))];
      if (await b.count()) {
        await b.first().click().catch(() => {}); await settle(page, 3000); found = true;
        const dlg = page.locator('[role=dialog]').first();
        await dlg.waitFor({ timeout: 20000 }).catch(() => row.failures.push('Build MVP dialog did not open'));
        const adv = dlg.getByRole('button', { name: /Advanced/ }).or(dlg.getByText(/^Advanced$/)).or(dlg.getByRole('radio', { name: /Advanced/ }));
        if (await adv.count()) { await adv.first().click().catch(() => {}); await settle(page, 1500); } else row.notes.push('no Advanced choice found');
        row.stepsBefore = await page.locator('ol[aria-label=Steps] li').allInnerTexts().catch(() => []);
        row.dialogText = (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 1200);
        const steps = (await page.locator('ol[aria-label=Steps] li').allInnerTexts().catch(() => [])).map((s) => s.replace(/\s+/g, ' ').trim());
        row.steps = steps;
        const d = steps.findIndex((s) => /What to deliver/i.test(s)); const w = steps.findIndex((s) => /Where it lives/i.test(s));
        if (d < 0) row.failures.push(`no "What to deliver" step; steps: ${steps.join(' > ')}`);
        if (w < 0) row.failures.push(`no "Where it lives" step; steps: ${steps.join(' > ')}`);
        if (d >= 0 && w >= 0 && !(w > d)) row.failures.push('"Where it lives" is not after "What to deliver"');
        if (d >= 0) { const s = page.locator('ol[aria-label=Steps] li').nth(d); await s.click().catch(() => {}); await settle(page, 1500); row.deliverText = (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 800); row.deliverHasPlacement = /where (it|the app) lives|placement|which folder/i.test(row.deliverText); }
        await page.screenshot({ path: `${out}/shots/REQ-009_${viewport}.png` });
      }
    }
    if (!found) row.failures.push('no run offered Build MVP in the first 12 runs');
  } catch (e) { row.failures.push(`harness: ${String(e.message).slice(0, 250)}`); }
  Object.assign(row, log); row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  console.log(JSON.stringify(row).slice(0, 5000)); res.rows.push(row); res.save(); await context.close();
}
await browser.close(); res.save();
