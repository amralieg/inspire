// REQ-293 and REQ-226 in the Build wizard (no MVP built, nothing launched): for each use case of the run, open Start Use Case MVP with Genie, step Next until the Data groups step, record the grouping line, choices and
// any Permission Required entry. Never clicks the final build button. Usage: --session <run id>
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { servedAssets } from './rowwalk.mjs';
const a = args(); const res = results(a.out, { walk: 'c115_wizard' });
const browser = await launch();
const body = async (p) => (await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
const step = async (p) => (await p.locator('[data-wizard-header] [aria-current="step"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const viewport of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  const names = (await page.getByRole('button').allInnerTexts()).filter((t) => /BELOW YOUR BAR|ABOVE|MEETS|\n[A-Z ]{6,}$/.test(t)).map((t) => t.split('\n')[0]).slice(0, Number(a.max || 40));
  res.meta = { names, served: await servedAssets(page).catch(() => []) };
  for (const [i, name] of names.entries()) {
    if (a.only && !name.includes(a.only)) continue;
    const m = mark(log); const r = { id: `wiz_${i}_${viewport}`, uc: name, viewport, steps: [], seen: [] };
    try {
      await page.goto('about:blank'); await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
      await page.getByRole('button', { name: new RegExp(esc(name)) }).first().click(); await settle(page, 1500);
      r.technique = (/Technique ([A-Za-z ]+?) (Details|1\.|Domain|Start|Not built|Built)/.exec(await body(page)) || [])[1]; if (a.peer && !/Peer/i.test(await body(page).then((t) => (/Technique [^.]{0,40}/.exec(t) || [''])[0]))) { r.skipped = 'not Peer Benchmarking'; res.rows.push(r); continue; }
      await page.getByRole('button', { name: /Start Use Case MVP/ }).last().click(); await settle(page, 4000); r.steps.push(`opened ${name}, clicked Start Use Case MVP with Genie`);
      for (let k = 0; k < 14 && !r.peerLine; k++) {
        const s = await step(page); r.seen.push(s); const bt = await body(page);
        r.perStep = r.perStep || {}; r.perStep[s] = { grouping: /group/i.test(bt), peerLine: await page.locator('[data-grouping-peer-entity]').count(), permission: /Permission Required/i.test(bt), technique: (/Technique ([A-Za-z ]+?) 1\. How/.exec(bt) || [])[1], text: bt.slice(bt.indexOf('Step '), bt.indexOf('Step ') + 1500) };
        if (/Permission Required/i.test(bt)) r.permission = bt.slice(0, 1500);
        if (await page.locator('[data-grouping-peer-entity]').count()) {
          r.peerLine = await page.locator('[data-grouping-peer-entity]').first().innerText().catch(() => null);
          r.choices = await page.locator('[data-grouping-choice]').evaluateAll((l) => l.map((e) => e.getAttribute('data-grouping-choice')));
          r.groupingText = (await body(page)).slice(0, 1200); r.shot = `shots/REQ-293_${i}_${viewport}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }); break;
        }
        if (/^1\./.test(s)) { await page.getByText(/Advanced MVP build settings/).first().click().catch(() => {}); r.steps.push('chose Advanced MVP build settings'); await settle(page, 800); }
        const next = page.getByRole('button', { name: /^(Next|Continue)/ }).first();
        if (!(await next.count())) { r.stop = `no Next on step "${s}"`; r.buttons = await page.getByRole('button').allInnerTexts(); break; }
        await next.click(); await settle(page, 2500);
      }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    r.page = (await body(page)).slice(0, 1800); if (!r.shot) { r.shot = `shots/wiz_${i}_${viewport}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {}); }
    Object.assign(r, since(log, m)); res.rows.push(r); res.save(); console.log(r.id, r.uc, r.seen.join('>'), r.peerLine || r.stop || r.error || '');
  }
}
await browser.close(); res.save();
