// REQ-608 live acceptance (UI flow audit): (walkf608b) the same probe on the finished-run views Review, Monitor, Build, plus the defaults endpoint and served asset hash.
// Per view: 0 hiddenChoices, plainChoices, smallTargets, lowContrast, hiddenUnderFooter and exactly 1 filled primary; the wizard dialog keeps one height and footer top.
// The probe file is copied beside this script before submit (cp ../../frontend/test/ui/support/uiFlowProbe.js uiFlowProbe.probe.mjs); never edited here.
import fs from 'node:fs';
import { checks, main } from './rowwalk.mjs';
const PROBE = fs.readFileSync(new URL(fs.existsSync(new URL('./uiFlowProbe.probe.mjs', import.meta.url)) ? './uiFlowProbe.probe.mjs' : '../../frontend/test/ui/support/uiFlowProbe.js', import.meta.url), 'utf8');
const RULES = ['hiddenChoices', 'plainChoices', 'smallTargets', 'lowContrast', 'hiddenUnderFooter'];
const probe = async (page) => { await page.waitForTimeout(800); return JSON.parse(await page.evaluate(PROBE)); };
const verdict = (c, view, r) => {
  for (const k of RULES) c.ok(!r[k].length, `${view}: ${k} ${r[k].length} ${JSON.stringify(r[k]).slice(0, 300)}`);
  c.ok(r.primaries === 1, `${view}: primaries ${r.primaries} ${JSON.stringify(r.primaryList || []).slice(0, 200)}`);
};
export const spec = {
  id: 'REQ-608B', title: 'UI flow probe: Review, Monitor, Build of a finished run; wizard skipped; served assets = build', needs: ['session'],
  route: () => '/#/',
  async steps(page) { await page.locator('[data-landing-actions]').first().waitFor({ timeout: 40000 }); },
  async expect(page, a) {
    const c = checks();
    const d = await page.evaluate(async () => (await fetch('/api/defaults')).json());
    c.ok(d.envSkipsSetupWizard === true, `defaults.envSkipsSetupWizard ${d.envSkipsSetupWizard}`);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    for (const h of (a.assets || 'index-CJWa6a3o.js,index-DW2VG1eW.css').split(',')) c.ok(assets.includes(h), `served assets ${assets.join(',')} lack ${h}`);
    for (const [name, hash] of [['Review', 'review'], ['Monitor', 'monitor'], ['Build', 'build']]) {
      await page.goto(`${process.env.WALK_APP.replace(/\/$/, '')}/#/${hash}/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(5000);
      c.ok(!(await page.getByRole('dialog').count()), `${name}: setup wizard or dialog shown`);
      verdict(c, name, await probe(page));
      await page.screenshot({ path: `${a.out}/shots/${name}_${page.viewportSize().width}.png` }).catch(() => {});
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
