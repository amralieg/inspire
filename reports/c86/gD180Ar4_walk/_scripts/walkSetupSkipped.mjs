// Installed build check: the installer's defaults make the server skip the Setup Wizard (envSkipsSetupWizard) and the home page shows no wizard; prints the served asset names.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'SETUP-SKIP', title: 'Installed App skips the Setup Wizard', needs: [],
  route: () => '/',
  async steps(page) {
    seen = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const html = await (await fetch('/')).text();
      return { skip: d.envSkipsSetupWizard, assets: [...html.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]), wizardText: /Setup Wizard/i.test(document.body.innerText) };
    });
    console.log('setup probe', JSON.stringify(seen));
  },
  async expect() { const c = checks(); c.ok(seen.skip === true, `envSkipsSetupWizard=${seen.skip}`); c.ok(!seen.wizardText, 'home shows Setup Wizard text'); return c.failures; },
};
main(spec, import.meta.url);
