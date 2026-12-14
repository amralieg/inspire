// walkgen phase 2 on the generated App (WALK_APP = its URL). Rows C66-C47004-CHIP and C72-GENAPP-NODECISION at 1440x900 and 1280x800.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const rows = [];
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport: vp });
  const shot = async (id) => { await page.screenshot({ path: `${out}/${id}_${vp}.png` }).catch(() => {}); };
  const finish = async (id, r) => { Object.assign(r, since(log, r._m)); delete r._m; const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length; r.rag = r.error || dirty ? 'FAIL' : r.rag; r.id = id; r.vp = vp; rows.push(r); writeFileSync(`${out}/rows.json`, JSON.stringify(rows, null, 1)); console.log(r.rag, id, vp, r.detail || r.error || ''); };
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  writeFileSync(`${out}/home_${vp}.txt`, await page.locator('body').innerText());
  await shot(`HOME`);
  // CHIP
  { const r = { _m: mark(log) };
    try {
      let chip = page.locator('button.sugg:visible');
      if (!(await chip.count())) { const ask = page.getByRole('button', { name: /^(Ask|Ask Genie)/ }).first(); if (await ask.count()) { await ask.click(); await page.waitForTimeout(2500); } chip = page.locator('button.sugg:visible'); }
      await chip.first().waitFor({ timeout: 20000 });
      const q = (await chip.first().innerText()).trim(); const before = (await page.locator('body').innerText()).length;
      await chip.first().click();
      let ans = '';
      for (let i = 0; i < 40; i++) { await page.waitForTimeout(3000); const t = await page.locator('body').innerText(); ans = t; if (!/Thinking|…$/.test(t.slice(-60)) && t.length > before + 80 && i > 2) break; }
      writeFileSync(`${out}/chip_${vp}.txt`, ans);
      const refused = /off.?topic|can.t help with that|outside (of )?(this|my)|only (answer|help)/i.test(ans.slice(before > 0 ? 0 : 0));
      r.detail = `clicked chip "${q.slice(0, 80)}"; grew ${ans.length - before} chars; refused=${refused}`; r.rag = !refused && ans.length > before + 80 ? 'PASS' : 'FAIL';
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await shot('C66-C47004-CHIP'); await finish('C66-C47004-CHIP', r); }
  // RECORD CARD
  { const r = { _m: mark(log) };
    try {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
      const row = page.locator('[data-record], tbody tr, [role=row], .rec-row, a[href*="record"]').first();
      await row.waitFor({ timeout: 20000 }); await row.click(); await settle(page, 4000);
      const t = await page.locator('body').innerText(); writeFileSync(`${out}/card_${vp}.txt`, t);
      const raw = /\b0 \/ 0 \/ Limit \d+ \/ 0\b|\b\d+\.\d{5,}\b|\$0 so far/.exec(t);
      const decision = await page.getByRole('button', { name: /approve|reject|decide|decision|accept|escalate|defer|mark|confirm/i }).count();
      r.detail = `opened first record; decision buttons=${decision}; raw=${raw ? raw[0] : 'none'}`; r.rag = decision > 0 && !raw ? 'PASS' : 'FAIL';
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await shot('C72-GENAPP-NODECISION'); await finish('C72-GENAPP-NODECISION', r); }
}
await browser.close();
