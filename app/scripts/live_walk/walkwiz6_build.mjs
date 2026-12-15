// REQ-054/062 prep (walkwiz6): Build MVP wizard from the Review list, one screenshot per step per viewport.
// Args: --session ID [--uc TITLE] [--launch] (--launch presses the final Build button, desktop only). Without --launch the wizard is closed before building.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'walkwiz6_build', session });
const browser = await launch();
const meta = { steps: {} };
const dlgSel = '[role=dialog],[aria-modal=true],dialog[open]';
for (const VP of (a.launch ? ['desktop'] : ['desktop', 'laptop'])) {
  const { page, log, context } = await openContext(browser, { viewport: VP, theme: 'light' });
  const shot = async (id) => page.screenshot({ path: `${out}/shots/${id}_${VP}.png` }).catch(() => {});
  const info = async () => page.evaluate((sel) => { const d = document.querySelector(sel); const root = d || document; return { dialog: !!d, text: (d ? d.innerText : '').replace(/\n+/g, ' / ').slice(0, 700), buttons: [...root.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 2).map((b) => `${b.disabled ? '!' : ''}${(b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}`).filter(Boolean) }; }, dlgSel);
  let m = mark(log);
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  const titles = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, '')).filter((x) => x !== 'all'));
  meta.titles = titles; const uc = a.uc || titles[0]; meta.uc = uc;
  await shot('B01_review'); let d = since(log, m);
  res.rows.push({ id: `${VP}_B01_review`, verdict: titles.length ? 'PASS' : 'FAIL', titles: titles.length, uc, ...d }); res.save();
  const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
  m = mark(log);
  await row.getByRole('button', { name: /Build MVP/ }).first().click(); await settle(page, 2500);
  const loaded = async () => page.waitForFunction((sel) => { const d = document.querySelector(sel); return d && !/Loading the (steps|use case)/.test(d.innerText); }, dlgSel, { timeout: 90000 }).catch(() => {});
  for (let i = 2; i < 14; i++) {
    await loaded(); await settle(page, 1000);
    const st = await info(); meta.steps[`${VP}_${i}`] = st;
    await shot(`B${String(i).padStart(2, '0')}_wizard`); d = since(log, m);
    res.rows.push({ id: `${VP}_B${String(i).padStart(2, '0')}_wizard`, verdict: st.dialog ? 'PASS' : 'FAIL', text: st.text, buttons: st.buttons, ...d }); res.save();
    writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
    const dlg = page.locator(dlgSel).first();
    const fin = dlg.getByRole('button', { name: /^(Build|Build MVP|Build now|Start build)$/ });
    if (await fin.count()) { if (a.launch) { await fin.first().click(); await settle(page, 5000); await shot('B99_launched'); meta.launched = true; } break; }
    const nx = dlg.getByRole('button', { name: /^(Next|Continue)/ });
    if (!(await nx.count()) || !(await nx.first().isEnabled().catch(() => false))) break;
    await nx.first().click(); await settle(page, 2000);
  }
  await page.keyboard.press('Escape').catch(() => {});
  await context.close();
}
writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1)); res.save();
await browser.close();
