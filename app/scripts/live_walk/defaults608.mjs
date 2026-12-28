// Build proof: GET /api/defaults (build sha, wizard skipped) and the served index bundle name, desktop, one screenshot.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'defaults608' });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
const info = await page.evaluate(async () => {
  const d = await fetch('/api/defaults').then((r) => r.json());
  const scripts = [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src'));
  return { build: d.build, agentVersion: d.agentVersion, envSkipsSetupWizard: d.envSkipsSetupWizard, autoSetup: d.autoSetup, scripts };
});
await page.screenshot({ path: `${a.out}/shots/DEFAULTS_desktop.png` });
res.rows.push({ id: 'DEFAULTS', ...info, ...log, rag: info.envSkipsSetupWizard === true && !log.consoleErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL' });
console.log(JSON.stringify(res.rows[0]));
res.save(); await browser.close();
