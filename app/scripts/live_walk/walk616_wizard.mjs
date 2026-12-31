// REQ-616: Start wizard after Start (data, config) up to, never pressing, launch. Outcome asserted at every step; one screenshot per state.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_wizard', viewport: VP });
const browser = await launch(); const { page, log, context } = await openContext(browser, { viewport: VP, theme: 'light' });
const LAUNCH = /\b(launch|begin discovery|start discovery|run discover|generate|submit|deploy|publish|install|delete|save)\b/i;
let n = 0;
const state = () => page.evaluate(() => ({
  url: location.hash,
  dialogs: document.querySelectorAll('[role=dialog],[role=alertdialog],[aria-modal=true],dialog[open]').length,
  heads: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.innerText.trim().slice(0, 40)).join('|'),
  buttons: [...(document.querySelector('[role=dialog],[aria-modal=true],dialog[open]') || document).querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 2 && !b.disabled).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean),
  fields: [...(document.querySelector('[role=dialog],[aria-modal=true],dialog[open]') || document).querySelectorAll('input,select,textarea')].filter((e) => e.getBoundingClientRect().width > 2).map((e) => e.getAttribute('aria-label') || e.name || e.type).slice(0, 30),
}));
async function row(id, desc, m, ok, evidence) {
  const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  res.rows.push({ id: `${VP}_${id}`, verdict: ok && !bad ? 'PASS' : 'FAIL', desc, evidence, ...d }); res.save();
  console.log(id, ok && !bad ? 'PASS' : 'FAIL', desc, evidence);
}
let m = mark(log);
await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
let st = await state();
await row('W01_start', 'open #/start', m, st.url === '#/start' && st.buttons.length > 3, `url ${st.url}, ${st.buttons.length} buttons`);
const open = page.getByRole('button', { name: /start new discovery/i }).first();
if (await open.count()) {
  m = mark(log); const before = st;
  await open.click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500); st = await state();
  await row('W02_open_wizard', 'click Start New Discovery', m, st.heads !== before.heads || st.dialogs > before.dialogs || st.fields.join() !== before.fields.join(), `dialogs ${before.dialogs}->${st.dialogs}; fields ${st.fields.length}`);
} else await row('W02_open_wizard', 'Start New Discovery button present', m, false, 'button not found');
res.rows.push({ id: `${VP}_W02_controls`, verdict: 'INFO', buttons: st.buttons, fields: st.fields }); res.save();
// Step forward through Next/Continue; never launch.
for (let i = 3; i < 12; i++) {
  const dlg = page.locator('[role=dialog],[aria-modal=true],dialog[open]').first();
  const name = dlg.getByLabel('Business Name'); if (await name.count() && !(await name.first().inputValue().catch(() => 'x'))) await name.first().fill('Walk test business').catch(() => {});
  const btns = dlg.getByRole('button', { name: /(next|continue|choose|select|use |skip|data|configure|catalog|schema|table|profile|advanced|show)/i });
  let target = null;
  for (let k = 0; k < await btns.count(); k++) { const t = (await btns.nth(k).innerText().catch(() => '')).trim(); if (!LAUNCH.test(t) && await btns.nth(k).isEnabled().catch(() => false)) { target = { loc: btns.nth(k), t }; break; } }
  if (!target) { res.rows.push({ id: `${VP}_W${i}_end`, verdict: 'INFO', note: 'no further Next-style button', buttons: st.buttons }); break; }
  m = mark(log); const before = st;
  await target.loc.click({ timeout: 8000 }).catch(() => {}); await settle(page, 1500); st = await state();
  const moved = st.heads !== before.heads || st.url !== before.url || st.fields.join() !== before.fields.join() || st.buttons.join() !== before.buttons.join();
  await row(`W${String(i).padStart(2, '0')}_${target.t.toLowerCase().replace(/\W+/g, '_').slice(0, 20)}`, `click ${target.t}`, m, moved, `heads ${st.heads.slice(0, 80)}; fields ${st.fields.length}`);
  res.rows.push({ id: `${VP}_W${i}_controls`, verdict: 'INFO', buttons: st.buttons, fields: st.fields }); res.save();
}
res.save(); await context.close(); await browser.close();
