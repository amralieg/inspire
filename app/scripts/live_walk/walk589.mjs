// REQ-589: the demo-ready surface on an installed build: the Runs list shows the demo run and the new-run wizard opens.
// Dumps the visible controls so a red row names what was on the page.
import { checks, main } from './rowwalk.mjs';
let snap = {};
export const spec = {
  id: 'REQ-589', title: 'Runs list shows the demo run; the wizard opens', needs: [],
  route: () => '/',
  async steps(page) {
    await page.waitForTimeout(5000);
    snap.home = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800);
    snap.controls = await page.evaluate(() => [...document.querySelectorAll('button,a,[role=tab]')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim()).filter(Boolean).slice(0, 60));
    const wiz = page.getByRole('button', { name: /new (run|discovery|use case)|start (a )?(new )?(run|discovery)|get started|build|create/i }).first();
    snap.wizardButton = (await wiz.count()) ? (await wiz.innerText()).trim() : '';
    if (snap.wizardButton) { await wiz.click({ timeout: 10000 }).catch(() => {}); await page.waitForTimeout(3000); }
    snap.afterClick = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800);
    snap.url = page.url();
    console.log('SNAP589', JSON.stringify(snap));
  },
  async expect(page) {
    const c = checks();
    c.ok(/demo/i.test(snap.home), 'no demo run on the home/runs list');
    c.ok(!!snap.wizardButton, 'no wizard entry button found');
    c.ok(snap.afterClick !== snap.home, 'wizard click changed nothing');
    return c.failures;
  },
};
main(spec, import.meta.url);
