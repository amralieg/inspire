// wk1 setup proof: the installed App answers /api/defaults with envSkipsSetupWizard true and the home page opens past the setup wizard.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'WK1-WIZARD-SKIPPED', title: 'Installed App skips the setup wizard (defaults endpoint)', needs: [],
  route: () => '/#/',
  async steps(page) {
    await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
    this.d = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: await r.json().catch(() => ({})) }; });
    this.url = page.url();
    this.wizard = await page.getByText(/Setup Wizard|Connect to Databricks/i).count();
    console.log('DEFAULTS', this.d.status, JSON.stringify({ skip: this.d.body.envSkipsSetupWizard, version: this.d.body.agentVersion, wh: !!this.d.body.warehouseId, db: !!this.d.body.inspireDatabase }), this.url, 'wizardText', this.wizard);
  },
  async expect() {
    const c = checks();
    c.ok(this.d.status === 200, `defaults ${this.d.status}`);
    c.ok(this.d.body.envSkipsSetupWizard === true, 'envSkipsSetupWizard not true');
    c.ok(!/setup/i.test(this.url), `url ${this.url}`);
    c.ok(this.wizard === 0, `wizard text present ${this.wizard}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
