// c130b7 batch 2: REQ-1554 value wizard outside-data step (plain choices, at most 3, a clear skip), desktop 1440x900 and laptop 1280x800.
// Args: --session <id>. Opens the value dialog of the first use case, steps Next through every page, records each page's text and choices; never presses Calculate.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'c130b7-value', session }); const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' }); const { page, log } = ctx; const m = mark(log);
  const r = { id: `REQ-1554_${viewport}`, req: 'REQ-1554', viewport, pages: [] }; const f = [];
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const dlg = page.locator('[role=dialog]').first(); await dlg.waitFor({ state: 'visible', timeout: 20000 }); await settle(page, 2000);
    for (let i = 0; i < 12; i++) {
      const pg = await page.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
      const txt = (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 900);
      const choices = await dlg.locator('input[type=radio], input[type=checkbox], [role=radio], [role=checkbox], [data-choice]').count();
      const skip = await dlg.getByRole('button', { name: /^Skip/ }).count();
      r.pages.push({ i, pg, choices, skip, txt });
      if (i === 0) await page.screenshot({ path: `${out}/shots/REQ-1554_first_${viewport}.png` }).catch(() => {});
      if (/macro|outside|external|market/i.test(`${pg} ${txt.slice(0, 200)}`)) {
        await page.screenshot({ path: `${out}/shots/REQ-1554_${viewport}.png` }).catch(() => {});
        r.outsideStep = { pg, choices, skip, txt };
        if (!skip) f.push('no Skip button on the outside-data step');
        const opts = await dlg.locator('[data-variant=secondary], [data-variant=primary]').allInnerTexts(); r.outsideStep.buttons = opts.map((s) => s.trim());
        break;
      }
      const next = dlg.getByRole('button', { name: /^Next/ }); if (!(await next.count())) break;
      await next.first().click().catch(() => {}); await settle(page, 1500);
    }
    if (!r.outsideStep) f.push('outside-data step not reached');
  } catch (e) { f.push('step error: ' + String(e.message).split('\n')[0].slice(0, 250)); }
  Object.assign(r, since(log, m)); if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) f.push('console/page error or 4xx/5xx');
  r.rag = f.length ? 'FAIL' : 'PASS'; if (f.length) r.why = f; res.rows.push(r); res.save(); console.log(r.rag, r.id, f.join(' | '));
  await ctx.context.close();
}
await browser.close(); res.save();
