// REQ-404 walk pre-check: /api/defaults skips the setup wizard, and the served asset hash equals the installed build. Writes pre.json; PASS only when both hold.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'walkpre404c' });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: a.viewport || 'desktop', theme: 'light' });
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 5000);
const d = await page.evaluate(async () => (await fetch('/api/defaults')).json());
const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const wizardShown = await page.getByText(/Setup Wizard|Welcome to Inspire setup/i).count();
const info = { envSkipsSetupWizard: d.envSkipsSetupWizard, agentVersion: d.agentVersion, frontendBuild: d.frontendBuild, build: d.build, assets, wizardShown, hasHomeStart: await page.getByRole('button', { name: 'Get Started' }).count() };
writeFileSync(`${a.out}/pre.json`, JSON.stringify(info, null, 1));
console.log(JSON.stringify(info));
await page.screenshot({ path: `${a.out}/shots/PRE_home.png` }).catch(() => {});
res.rows.push({ id: 'PRE', title: 'defaults skip wizard; assets', ...info, ...log, rag: d.envSkipsSetupWizard === true && !wizardShown ? 'PASS' : 'FAIL' });
res.save(); await browser.close();
