// REQ-514: in the Build MVP wizard the App (with its Genie) is decided and always built; Dashboard and Alert are the only two options.
// Usage: [--session <finished run id>] (default: the first finished run the App lists). Opens Review, starts Build MVP on the first use case, steps Next (never Build it Now) until the outputs choice shows, then checks it.
import { checks, main } from './rowwalk.mjs';
const FINAL = /All Good, Build it Now/;
export const spec = {
  id: 'REQ-514', title: 'Build wizard: App decided, only Dashboard and Alert are options', needs: [],
  route: () => '/#/start',
  async steps(page, a) {
    let session = a.session;
    if (!session) {
      // the App's own sessions read carries the database and warehouse it was installed with: take the response the page itself makes.
      const got = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/inspire/sessions' && r.ok(), { timeout: 45000 }).catch(() => null);
      await page.goto(`${new URL(page.url()).origin}/#/results`, { waitUntil: 'domcontentloaded' });
      const resp = await got;
      const j = resp ? await resp.json().catch(() => ({})) : {};
      const l = Array.isArray(j) ? j : (j.sessions || j.items || []);
      console.log(`sessions listed: ${l.length}; first keys: ${l[0] ? Object.keys(l[0]).slice(0, 12).join(',') : '-'}; url ${resp ? resp.url().replace(/\?.*/, '') : 'none'}`);
      const fin = l.find((s) => /finish|complete|done|success/i.test(String(s.status || s.state || s.phase || ''))) || l[0];
      session = fin && (fin.session_id || fin.id || fin.run_id);
    }
    // no finished run on this App: the built-in demo Review (DEMO in c104lib.mjs) carries the same Build MVP button and wizard.
    await page.goto(`${new URL(page.url()).origin}${session ? `/#/review/${session}` : '/#/demo/kinds-retail/review'}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
    const dlg = page.locator('[role=dialog]:visible').last();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    for (let k = 0; k < 14 && !(await dlg.locator('[data-choice="outputs"]').count()) && !(await dlg.getByRole('button', { name: FINAL }).count()); k++) {
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    await dlg.locator('[data-choice="outputs"]').waitFor({ state: 'visible', timeout: 15000 });
  },
  async expect(page) {
    const c = checks();
    const card = page.locator('[data-output="app"]');
    c.ok((await card.count()) === 1, 'no single App card');
    if (await card.count()) {
      c.ok((await card.locator('input,button,[role="checkbox"],[role="switch"]').count()) === 0, 'the App card has a control');
      const t = await card.innerText();
      c.ok(/App/.test(t) && /Genie/.test(t) && /always built/i.test(t), `App card text: ${t.replace(/\s+/g, ' ').slice(0, 120)}`);
    }
    c.ok((await page.locator('[data-choice="outputs"] input[type="checkbox"], [data-choice="outputs"] [role="switch"], [data-choice="outputs"] [role="checkbox"]').count()) === 2, 'not exactly two options');
    await c.visible(page.getByRole('checkbox', { name: /^Dashboard/ }), 'Dashboard option missing', 5000);
    await c.visible(page.getByRole('checkbox', { name: /^Alert/ }), 'Alert option missing', 5000);
    for (const gone of [/^Notebook/, /^Genie Agent/, /^Metric view/i, /^Job/]) c.ok((await page.getByRole('checkbox', { name: gone }).count()) === 0, `extra choice ${gone}`);
    c.ok((await page.locator('[data-output]').count()) === 3, 'not App, Dashboard and Alert cards only');
    return c.failures;
  },
};
main(spec, import.meta.url);
