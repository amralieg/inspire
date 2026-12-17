// REQ-606, REQ-608 (wk608): the ui-flow probe (frontend/test/ui/support/uiFlowProbe.js, copied next to this script as uiFlowProbe.js at submit time) on every
// step of the Start wizard of an installed App. Never presses a launch button. One row and one screenshot per step; the five numbers are
// hiddenChoices, plainChoices, smallTargets, lowContrast and primaries (exactly 1 wanted). Usage: walk608probe.mjs --viewport desktop|laptop --out DIR
import { readFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const PROBE = readFileSync(new URL('./uiFlowProbe.js', import.meta.url), 'utf8');
const res = results(out, { walk: 'walk608probe', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const LAUNCH = /\b(launch|begin discovery|start discovery|run discover|generate|submit|deploy|publish|install|delete|save)\b/i;
const dlg = () => page.locator('[role=dialog],[aria-modal=true]').first();
const stepId = () => dlg().locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
const probe = async () => JSON.parse(await page.evaluate(PROBE));
async function row(id, m, extra = {}) {
  const r = await probe(); const d = since(log, m);
  const n = (k) => r[k].length;
  const nums = { hiddenChoices: n('hiddenChoices'), plainChoices: n('plainChoices'), smallTargets: n('smallTargets'), lowContrast: n('lowContrast'), primaries: r.primaries };
  const clean = !nums.hiddenChoices && !nums.plainChoices && !nums.smallTargets && !nums.lowContrast && nums.primaries === 1;
  const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  await page.screenshot({ path: `${out}/shots/wk608_${id}_${VP}.png` }).catch(() => {});
  res.rows.push({ id: `${VP}_${id}`, verdict: clean && !bad ? 'PASS' : 'FAIL', ...nums, detail: Object.fromEntries(['hiddenChoices', 'plainChoices', 'smallTargets', 'lowContrast'].filter((k) => r[k].length).map((k) => [k, r[k]])), primaryList: r.primaryList, ...d, ...extra });
  res.save(); console.log(id, VP, JSON.stringify(nums), clean && !bad ? 'PASS' : 'FAIL');
}
let m = mark(log);
await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
await row('home_start', m);
m = mark(log);
await page.getByRole('button', { name: /start new discovery/i }).first().click(); await settle(page, 1500);
const seen = new Set();
for (let i = 0; i < 10; i++) {
  const id = (await stepId()) || `unknown${i}`;
  const name = dlg().getByLabel('Business Name');
  if (id === 'start' && await name.count() && !(await name.first().inputValue().catch(() => 'x'))) await name.first().fill('Probe test business');
  if (id === 'path') { const p = dlg().locator('[data-wiz-path="discover"]'); if (await p.count()) await p.first().click().catch(() => {}); }
  await settle(page, 1200);
  await row(`step${i + 1}_${id}`, m);
  if (seen.has(id) && id !== 'path') break; seen.add(id);
  m = mark(log);
  const next = dlg().getByRole('button', { name: /^(Next|Find suitable for me)$/ }).first();
  if (!(await next.count()) || LAUNCH.test(await next.innerText().catch(() => '')) || !(await next.isEnabled().catch(() => false))) {
    res.rows.push({ id: `${VP}_end`, verdict: 'INFO', note: `no enabled Next after step ${id}`, buttons: await dlg().locator('button').allInnerTexts().catch(() => []) }); break;
  }
  await next.click({ timeout: 8000 }).catch(() => {}); await settle(page, 2000);
}
res.save(); await browser.close();
