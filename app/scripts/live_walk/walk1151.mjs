// REQ-1151: the walked App must be built from the current shell: the asset served by the App is the asset of the build under test, else the row is red with "older than dev".
// Usage: --build <asset file of the dev build, e.g. index-BWby2VSo.js>.
import { checks, main, servedAssets } from './rowwalk.mjs';
export const staleShell = (served, want) => (served.some((s) => s === want) ? null : `served shell ${served.filter((s) => /^index-/.test(s)).join(',') || '(no index asset)'} is older than dev (${want})`);
export const spec = {
  id: 'REQ-1151', title: 'The walked App serves the shell of the current dev build', needs: ['build'],
  route: () => '/',
  async expect(page, a) {
    const c = checks();
    const why = staleShell(await servedAssets(page), a.build);
    c.ok(!why, why);
    return c.failures;
  },
};
main(spec, import.meta.url);
