// walkgenapp R01: the installed App skips the Setup Wizard (defaults say envSkipsSetupWizard) and serves the build's entry asset.
// Usage: --entry <assets/index-HASH.js of the build>. Prints the defaults build fields and the served entry script.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'GENAPP-R01', title: 'Installed App skips the wizard and serves the build asset', needs: ['entry'],
  route: () => '/',
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const d = await page.evaluate(async () => (await fetch('/api/defaults')).json());
    console.log('defaults', JSON.stringify({ agentVersion: d.agentVersion, envSkipsSetupWizard: d.envSkipsSetupWizard, isDatabricksApp: d.isDatabricksApp, frontendBuild: d.frontendBuild, build: d.build }));
    c.ok(d.envSkipsSetupWizard === true, 'defaults.envSkipsSetupWizard is not true');
    c.ok(!!d.warehouseId && !!d.inspireDatabase, 'defaults has no warehouse or tracking database');
    const srcs = await page.evaluate(() => [...document.scripts].map((s) => s.src));
    console.log('scripts', JSON.stringify(srcs));
    c.ok(srcs.some((s) => s.endsWith(a.entry)), `served entry asset is not ${a.entry}`);
    const body = await page.locator('body').innerText();
    c.ok(!/Setup Wizard|Personal Access Token/i.test(body), 'the Setup Wizard text is on the page');
    return c.failures;
  },
};
main(spec, import.meta.url);
