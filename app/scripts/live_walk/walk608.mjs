// REQ-608 live acceptance (UI flow audit): the in-repo ui-flow probe on the installed App's views reachable without a finished run: Home, Start, and every wizard step.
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
  id: 'REQ-608', title: 'UI flow probe: Home, Start, wizard steps (0 hiddenChoices/plainChoices/smallTargets/lowContrast, 1 primary, constant dialog frame)', needs: [],
  route: () => '/#/',
  async steps(page) { await page.locator('[data-landing-actions]').first().waitFor({ timeout: 40000 }); },
  async expect(page, a) {
    const c = checks();
    verdict(c, 'Home', await probe(page));
    await page.getByRole('button', { name: /Get Started/ }).first().click();
    if (!(await c.visible(page.locator('[data-start-new]'), 'Start: [data-start-new] missing', 30000))) return c.failures;
    verdict(c, 'Start', await probe(page));
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog').first();
    if (!(await c.visible(dialog, 'wizard dialog did not open'))) return c.failures;
    const next = dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ });
    const frame = () => dialog.evaluate((d) => { const b = [...d.querySelectorAll('button')].find((x) => /^Next$|Find suitable/.test(x.textContent.trim())); return [Math.round(d.getBoundingClientRect().height), b && Math.round(b.getBoundingClientRect().top)]; });
    const frames = [];
    const view = async (name) => { verdict(c, `Wizard ${name}`, await probe(page)); frames.push([name, await frame()]); };
    await view('Start');
    await dialog.getByPlaceholder(/Contoso/).fill('Example Co');
    await view('Start filled');
    await next.click(); await view('Path');
    await dialog.locator('[data-wiz-path="discover"]').click(); await view('Path picked');
    await next.click(); await view('Choose');
    await dialog.locator('[data-wiz-step="data"]').locator('[data-wiz-kind="find"]').click();
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next$|Find suitable/.test(x.textContent.trim())); return b && !b.disabled; }, null, { timeout: 20000 }).catch(() => c.ok(false, 'Wizard Data: Next stayed disabled'));
    await view('Data');
    for (const [n, f] of frames) c.ok(JSON.stringify(f) === JSON.stringify(frames[0][1]), `Wizard ${n}: dialog height/footer top ${JSON.stringify(f)} vs ${JSON.stringify(frames[0][1])}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
