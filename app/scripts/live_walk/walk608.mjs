// REQ-608: every demo page shows its demo switch as visible icon cards (0 hiddenChoices), at 1440x900 and 1280x800.
// Needs uiFlowProbeSrc.mjs (a copy of uiFlowProbe.js; walk_task copies only .mjs) next to this script (copied from app/frontend/test/ui/support at submit time). One row per demo and viewport; shots named by row id.
import { readFileSync } from 'node:fs';
import { args, launch, openContext, settle, results } from './walklib.mjs';
import { APP } from './walklib.mjs';

const a = args();
const out = a.out;
const PROBE = readFileSync(new URL('./uiFlowProbeSrc.mjs', import.meta.url), 'utf8');
const res = results(out, { walk: 'walk608' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const base = { viewport };
  try {
    await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 4000);
    base.assets = await page.evaluate(() => [...document.scripts].map((s) => s.src.split('/').pop()).filter((n) => /^index-/.test(n)));
    const open = page.getByRole('button', { name: /open the demo/i });
    if (!(await open.count())) {
      await page.getByRole('button', { name: /get started|start/i }).first().click().catch(() => {});
      await settle(page, 2500);
    }
    await open.first().click({ timeout: 20000 });
    await page.locator('section[aria-label="Demo"]').waitFor({ timeout: 30000 });
    await settle(page, 2500);
    const group = page.getByRole('radiogroup', { name: 'Choose a demo' });
    await group.waitFor({ timeout: 20000 });
    const n = await group.getByRole('radio').count();
    for (let i = 0; i < n; i++) {
      const id = `REQ608_demo${i + 1}_${viewport}`;
      const row = { id, viewport, ...base };
      const m = log.badResponses.length;
      try {
        const card = group.getByRole('radio').nth(i);
        row.card = (await card.innerText()).trim().slice(0, 60);
        await card.click();
        await settle(page, 3500);
        row.picked = await card.getAttribute('aria-checked');
        row.selects = await page.locator('section[aria-label="Demo"] select').count();
        const p = JSON.parse(await page.evaluate(PROBE));
        row.hiddenChoices = p.hiddenChoices;
        row.cardsVisible = await group.getByRole('radio').evaluateAll((els) => els.every((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 40 && e.offsetParent !== null; }));
        row.shot = `shots/${id}.png`;
        await page.screenshot({ path: `${out}/${row.shot}`, fullPage: false });
        row.fails = [];
        if (row.picked !== 'true') row.fails.push('card not picked');
        if (row.selects) row.fails.push('native select present');
        if (row.hiddenChoices.length) row.fails.push(`hiddenChoices ${JSON.stringify(row.hiddenChoices)}`);
        if (!row.cardsVisible) row.fails.push('cards not visible');
      } catch (e) { row.fails = [String(e.message).split('\n')[0].slice(0, 300)]; }
      row.consoleErrors = log.consoleErrors.slice(); row.pageErrors = log.pageErrors.slice(); row.badResponses = log.badResponses.slice();
      row.rag = !row.fails.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
      if (row.rag !== 'PASS') red++;
      console.log(`${row.rag} ${id} card="${row.card}" fails=${JSON.stringify(row.fails)} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')}`);
      res.rows.push(row);
    }
    if (!n) { red++; res.rows.push({ id: `REQ608_none_${viewport}`, rag: 'FAIL', fails: ['no demo cards'] }); }
  } catch (e) {
    red++; res.rows.push({ id: `REQ608_setup_${viewport}`, rag: 'FAIL', fails: [String(e.message).split('\n')[0].slice(0, 400)], assets: base.assets });
    console.log('FAIL setup', viewport, String(e.message).slice(0, 300));
    await page.screenshot({ path: `${out}/shots/REQ608_setup_${viewport}.png` }).catch(() => {});
  }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
