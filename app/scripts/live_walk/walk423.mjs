// REQ-423 (D-MATRIX-1A): the installed App ran its model-access pre-launch check as its own service principal and serves the record on /api/defaults (modelAccess).
// A record in state 'checked' names the setup, whether the run is blocked and which model is callable; a blocked record carries the steps that clear it.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-423', title: 'Model-access pre-launch check ran on the installed App and states its world', needs: [],
  route: () => '/',
  async steps(page) {
    seen = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const html = await (await fetch('/')).text();
      return { modelAccess: d.modelAccess || null, assets: [...html.matchAll(/assets\/[\w.-]+\.(?:js|css)/g)].map((m) => m[0]) };
    });
    console.log('modelAccess probe', JSON.stringify(seen));
  },
  async expect() {
    const c = checks(); const m = seen.modelAccess || {};
    c.ok(m.state === 'checked', `modelAccess.state=${m.state} reason=${m.reason || ''}`);
    c.ok(typeof m.blocked === 'boolean', `blocked=${m.blocked}`);
    c.ok(typeof m.setup === 'string' && m.setup.length > 0, `setup=${m.setup}`);
    c.ok(m.blocked === true ? Array.isArray(m.steps) && m.steps.length > 0 : !!m.callable, `blocked=${m.blocked} callable=${JSON.stringify(m.callable)} steps=${(m.steps || []).length}`);
    c.ok(!!m.principal, 'record names no principal');
    return c.failures;
  },
};
main(spec, import.meta.url);
