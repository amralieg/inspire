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
    // The landing page precedes the Runs list: the demo run is judged on the page after the entry click.
    snap.afterClick = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 3000);
    const nw = page.getByRole('button', { name: /start new discovery|new (run|discovery)/i }).first();
    snap.newRunButton = (await nw.count()) ? (await nw.innerText()).trim() : '';
    if (snap.newRunButton) { await nw.click({ timeout: 10000 }).catch(() => {}); await page.waitForTimeout(3000); }
    snap.wizard = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800);
    snap.url = page.url();
    console.log('SNAP589', JSON.stringify(snap));
  },
  async expect(page) {
    const c = checks();
    c.ok(/demo/i.test(snap.afterClick), 'no demo run on the runs list');
    c.ok(!!snap.wizardButton, 'no entry button found on the landing page');
    c.ok(!!snap.newRunButton, 'no new-run button on the runs list');
    c.ok(snap.wizard !== snap.afterClick, 'new-run click opened no wizard');
    return c.failures;
  },
};
main(spec, import.meta.url);
