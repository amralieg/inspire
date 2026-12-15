// Browser-session probe: opens the App as the walk SP in a real browser context and reads /api/defaults from the page
// (same session and headers as the UI). Records whether the wizard (setup gate) is shown. Args: --out dir
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, APP, launch, openContext } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const browser = await launch(); const rows = [];
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport });
  await page.goto(APP + '/#/home', { waitUntil: 'networkidle' }).catch(() => {});
  const d = await page.evaluate(async () => { const r = await fetch('/api/defaults'); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) { /* not json */ } return { status: r.status, keys: Object.keys(j), canManage: j.canManage, setupNeeded: j.setupNeeded, agentVersion: j.agentVersion, inspireDatabase: !!j.inspireDatabase, warehouseId: !!j.warehouseId, head: t.slice(0, 300) }; });
  const body = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
  const wizardShown = /setup|get started with inspire|grant|permission/i.test(body) && !(await page.getByRole('button', { name: 'Get Started' }).count());
  await page.screenshot({ path: `${a.out}/WIZ_SKIP_${viewport}.png` });
  rows.push({ viewport, defaults: d, getStartedVisible: await page.getByRole('button', { name: 'Get Started' }).count(), wizardShown, body, log });
  await context.close();
}
writeFileSync(`${a.out}/probe_wiz.json`, JSON.stringify(rows, null, 1));
console.log(JSON.stringify(rows.map((r) => ({ v: r.viewport, st: r.defaults.status, cm: r.defaults.canManage, gs: r.getStartedVisible, wz: r.wizardShown, err: r.log.consoleErrors.length + r.log.badResponses.length }))));
await browser.close();
