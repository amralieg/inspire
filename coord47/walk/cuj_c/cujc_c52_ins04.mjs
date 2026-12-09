// c52 b5: INS-AMR-04 live check on a generated App (--app is the generated App via submit_walk --app). Read-only.
// Rows per cell: I04_page (#/<uc>), I04_genie (#/<uc>/genie). Records body text, set-aside/needs-built wording, Genie input state; fetches /logz for [APP-SET-ASIDE].
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, THEMES, APP } from './walklib.mjs';
const a = args(); const out = a.out; const ucs = String(a.uc || 'ai006uc006').split(',');
const res = results(out, { walk: 'c52_ins04', ucs });
const browser = await launch();
const BAD = /needs? (its|your) use case (to be )?built again|set aside|not (been )?built/i;
for (const viewport of ['desktop', 'phone']) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme }); const { page, log } = ctx;
  for (const uc of ucs) for (const [id, route] of [['I04_page', `#/${uc}`], ['I04_genie', `#/${uc}/genie`]]) {
    const m = mark(log); const r = { id: `${id}_${uc}`, viewport, theme, route }; const t0 = Date.now();
    try {
      await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
      const body = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
      r.text = body.slice(0, 700); r.badWording = (body.match(BAD) || [])[0] || null;
      r.inputs = await page.locator('textarea, input[type=text], input:not([type])').evaluateAll((l) => l.filter((x) => x.offsetParent).map((x) => `${x.placeholder || x.getAttribute('aria-label') || x.name}:${x.disabled ? 'disabled' : 'enabled'}`));
      r.hasNumbers = /\d{2,}/.test(body); r.rag = r.badWording || !r.hasNumbers ? 'FAIL' : 'PASS';
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    r.shot = `shots/${id}_${uc}_${viewport}_${theme}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); r.seconds = Math.round((Date.now() - t0) / 1000);
    if (r.error || r.consoleErrors.length || r.badResponses.length) r.rag = 'FAIL';
    res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${viewport}/${theme} ${r.badWording || r.error || ''}`);
  }
  await ctx.context.close();
}
for (const p of ['/logz', '/api/app']) {
  const t = await fetch(APP + p, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } }).then(async (r) => `${r.status}\n${(await r.text()).slice(0, 200000)}`).catch((e) => `ERR ${e.message}`);
  writeFileSync(`${out}/${p.replace(/\W/g, '_')}.txt`, t.split(process.env.WALK_TOKEN || '\0').join('***'));
}
await browser.close();
