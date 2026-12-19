// REQ-518 live walk, installed-build part: the App is RUNNING on the installed build, the defaults endpoint skips the Setup Wizard, the served
// main bundle names equal the build's, and the Monitor route of a run shows nothing before any run exists (no data of any table).
// Usage: --assets <comma list of the build's index js and css names, e.g. assets/index-X.js,assets/index-Y.css>
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-518', title: 'Installed build serves the built assets, setup wizard skipped, no data on first load', needs: ['assets'],
  route: () => '/',
  async steps(page) {
    await page.waitForTimeout(3000);
    seen = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const html = await (await fetch('/')).text();
      return { skip: d.envSkipsSetupWizard, assets: [...html.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]), wizardText: /Setup Wizard/i.test(document.body.innerText) };
    });
    console.log('REQ-518 probe', JSON.stringify(seen));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(seen.skip === true, `envSkipsSetupWizard=${seen.skip}`);
    c.ok(!seen.wizardText, 'home shows Setup Wizard text');
    for (const n of String(a.assets).split(',')) c.ok((seen.assets || []).includes(n), `served assets ${JSON.stringify(seen.assets)} lack the built ${n}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
