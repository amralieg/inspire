// REQ-668 probe: records the served asset names (compare with the build hash via --build) and lists the App's finished runs for the documents walk.
// Usage: --build <hash fragment of the built index-*.js>
import { checks, main } from './rowwalk.mjs';
import { assetsOf } from './c104lib.mjs';
export const spec = {
  id: 'REQ-668probe', title: 'Served asset hash equals the build; list finished runs', needs: [],
  route: () => '/',
  async steps(page, a) {
    await page.waitForLoadState('networkidle').catch(() => {});
    a.assets = await assetsOf(page);
    a.sessions = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json();
      const r = await fetch('/api/inspire/sessions?inspire_database=' + encodeURIComponent(d.inspireDatabase || '') + '&warehouse_id=' + encodeURIComponent(d.warehouseId || ''));
      return { defaults: d, status: r.status, body: (await r.text()).slice(0, 6000) };
    });
    console.log('REQ668 served assets ' + JSON.stringify(a.assets));
    console.log('REQ668 sessions ' + JSON.stringify(a.sessions));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(!a.build || (a.assets || []).some((x) => x.includes(String(a.build))), `served assets ${(a.assets || []).join(',')} do not contain build ${a.build}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
