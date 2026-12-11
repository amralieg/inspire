import test from 'node:test';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);
const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };

for (let n = 0; n < 12; n += 1) {
  test(`diag ${n}`, async () => {
    const ui = await openUi('wizard', ME);
    const { page } = ui;
    const log = [];
    const t0 = Date.now();
    const at = () => Date.now() - t0;
    page.on('request', (r) => { if (r.url().includes('/api/')) log.push(`${at()} REQ ${r.method()} ${r.url().slice(-70)}`); });
    page.on('response', async (r) => { if (r.url().includes('/api/')) { const b = /grouping\/profile|answers\?/.test(r.url()) ? await r.text().catch(() => '?') : ''; log.push(`${at()} RES ${r.status()} ${r.url().slice(-40)} POST=${(r.request().postData() || '').slice(0, 200)} BODY=${b.slice(0, 300)}`); } });
    page.on('requestfailed', (r) => log.push(`${at()} FAIL ${r.url().slice(-70)}`));
    try {
      await goToStep(page, 'Measure');
      log.push(`${at()} on Measure`);
      await page.locator('[data-money-next]').first().waitFor();
      log.push(`${at()} next visible`);
      await page.locator('[data-money-next]').click();
      log.push(`${at()} clicked`);
      await page.locator('[data-money-window]').waitFor({ timeout: 8000 });
    } catch (e) {
      const txt = await page.locator('[data-money-current]').innerText().catch(() => 'none');
      console.log(`DIAGFAIL ${n}: ${String(e.message).slice(0, 80)}\nli=${txt.replace(/\n/g, ' | ').slice(0, 200)}\n${log.join('\n')}`);
      throw e;
    } finally {
      await ui.close();
    }
  });
}
