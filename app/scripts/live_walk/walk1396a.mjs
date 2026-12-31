// REQ-1396 demo generation: the Generate data page starts the demo build (step 1 generate_demo_data, step 2 discovery) and the App answers with both steps and a run id.
import { checks, main } from './rowwalk.mjs';
import { recordSession } from './recordSession.mjs';
export const spec = {
  id: 'REQ-1396-DEMO-START', title: 'Generate data page starts the demo build and Discover', needs: [],
  route: () => '/#/generate-data',
  async steps(page) {
    await page.getByPlaceholder(/Regional Airline/).fill('Scratch Retail Demo', { timeout: 30000 });
    await page.getByPlaceholder(/build a demo for an airline/).fill('A small retailer: orders, products and daily store sales, about a thousand rows per table.');
    this.resp = page.waitForResponse((r) => r.url().includes('/api/demo-data/start') && r.request().method() === 'POST', { timeout: 120000 });
    await page.getByRole('button', { name: /Generate data/ }).click();
    const r = await this.resp;
    this.status = r.status();
    this.body = await r.json().catch(() => ({}));
    recordSession(this.body.session_id);
    console.log('DEMO_START', this.status, JSON.stringify({ session: this.body.session_id, run: this.body.inspire_run_id, job: this.body.inspire_job_id, steps: (this.body.steps || []).map((s) => s.key), error: this.body.error }));
  },
  async expect() {
    const c = checks();
    c.ok(this.status === 200 || this.status === 202, `start answered ${this.status}: ${JSON.stringify(this.body).slice(0, 200)}`);
    const keys = (this.body.steps || []).map((s) => s.key);
    c.ok(keys.includes('generate_demo_data') && keys.includes('inspire_discovery'), `steps ${keys}`);
    c.ok(!!this.body.inspire_run_id, 'no run id');
    return c.failures;
  },
};
main(spec, import.meta.url);
