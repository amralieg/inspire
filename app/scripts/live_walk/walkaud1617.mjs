// REQ-AUD-16 / REQ-AUD-17 (process rules, no UI surface): the installed build is up, skips the Setup Wizard and serves its assets with no console errors or 4xx/5xx.
// Usage: --row REQ-AUD-16|REQ-AUD-17 [--build ASSET_HASH]. Prints the served asset names; a given --build must appear among them.
import { checks, main } from './rowwalk.mjs';
const i = process.argv.indexOf('--row');
const row = i > 0 ? process.argv[i + 1] : 'REQ-AUD-16';
let seen = {};
export const spec = {
  id: row, title: 'Installed build serves its assets and skips the Setup Wizard', needs: [],
  route: () => '/',
  async steps(page, a) {
    seen = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const html = await (await fetch('/')).text();
      return { skip: d.envSkipsSetupWizard, assets: [...html.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]), wizardText: /Setup Wizard/i.test(document.body.innerText) };
    });
    console.log('asset probe', JSON.stringify(seen), 'build', a.build || 'none');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(seen.skip === true, `envSkipsSetupWizard=${seen.skip}`);
    c.ok(!seen.wizardText, 'home shows Setup Wizard text');
    c.ok(seen.assets.length > 0, 'no served assets');
    if (a.build) c.ok(seen.assets.some((x) => x.includes(a.build)), `build ${a.build} not in served assets`);
    return c.failures;
  },
};
main(spec, import.meta.url);
