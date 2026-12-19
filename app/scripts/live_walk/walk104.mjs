// REQ-104: Build next: a highlighted "Build Now" that submits with the current App's settings (no wizard) and an outline "Build custom" that opens the wizard.
// Usage: --session <run id> [--uc <live use case id>]. Desktop (1440x900) clicks Build Now and lets the submit through; laptop (1280x800) clicks Build custom.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-104', title: 'Build next: Build Now highlighted and submits, Build custom opens the wizard', needs: ['session'],
  // --uc is optional: a use case id that no longer matches a row (the session's rows change after a build) leaves the detail pane empty, so without it the page opens on the session's first row, the live MVP.
  route: (a) => (a.uc ? `/#/build/${a.session}/${a.uc}` : `/#/build/${a.session}`),
  async steps(page, a) {
    a.submits = []; a.shape = {}; a.runNo = (a.runNo || 0) + 1; a.mode = a.runNo === 1 ? 'now' : 'custom'; a.wizardAfterNow = undefined; a.wizardAfterCustom = undefined;
    page.on('request', (r) => { if (/\/api\/inspire\/implement\/submit/.test(r.url()) && r.method() === 'POST') a.submits.push({ body: r.postData() || '' }); });
    page.on('response', (r) => { if (/\/api\/inspire\/implement\/submit/.test(r.url()) && a.submits.length) a.submits[a.submits.length - 1].status = r.status(); });
    a.denied = []; page.on('response', async (r) => { if (r.status() === 403) a.denied.push(`${new URL(r.url()).pathname} ${(await r.text().catch(() => '')).slice(0, 300)}`); });
    await page.locator('[data-build-next-step]').first().waitFor({ timeout: 90000 });
    const now = page.locator('[data-build-now]').first(), custom = page.locator('[data-build-custom]').first();
    await now.waitFor({ timeout: 30000 });
    a.shape = await page.evaluate(() => {
      const bg = (e) => getComputedStyle(e).backgroundColor;
      const n = document.querySelector('[data-build-now]'), c = document.querySelector('[data-build-custom]');
      return { nowBg: bg(n), customBg: bg(c), nowText: n.innerText.trim(), customText: c.innerText.trim(), rows: document.querySelectorAll('[data-next-step-row]').length };
    });
    const wizardOpen = () => page.locator('[data-wizard-body],[data-wizard-loading],[data-wizard-load-error]').count();
    a.wizardBefore = await wizardOpen();
    if (a.mode === 'now') { const sent = page.waitForResponse((r) => /\/api\/inspire\/implement\/submit/.test(r.url()) && r.request().method() === 'POST', { timeout: 120000 }).catch(() => null); await now.click(); await sent; await page.waitForTimeout(2000); a.wizardAfterNow = await wizardOpen(); return; }
    await custom.click(); await page.locator('[data-wizard-body],[data-wizard-loading],[data-wizard-load-error]').first().waitFor({ timeout: 30000 }).catch(() => {});
    a.wizardAfterCustom = await wizardOpen();
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.shape.rows > 0, 'Build next lists no use case');
    c.ok(a.shape.nowText === 'Build Now' || /Building/.test(a.shape.nowText), `Build Now label is "${a.shape.nowText}"`);
    c.ok(/^Build custom/.test(a.shape.customText || ''), `Build custom label is "${a.shape.customText}"`);
    c.ok(a.shape.nowBg !== a.shape.customBg && a.shape.nowBg !== 'rgba(0, 0, 0, 0)', `Build Now is not highlighted: bg ${a.shape.nowBg} vs custom ${a.shape.customBg}`);
    c.ok(a.wizardBefore === 0, 'wizard already open before any click');
    if (a.mode === 'now') {
      c.ok(a.submits.length === 1, `Build Now made ${a.submits.length} submit requests, expected 1`);
      c.ok(a.wizardAfterNow === 0, 'Build Now opened the wizard');
      if (a.submits[0]) c.ok(a.submits[0].status >= 200 && a.submits[0].status < 300, `submit answered ${a.submits[0].status}`);
    } else {
      c.ok(a.wizardAfterCustom > 0, 'Build custom did not open the wizard');
      c.ok(a.submits.length === 0, 'Build custom submitted a build');
    }
    a.evidence = { denied: a.denied, shape: a.shape, submits: a.submits.map((s) => ({ status: s.status, body: s.body.slice(0, 120) })) };
    console.log('EVIDENCE', JSON.stringify(a.evidence));
    return c.failures;
  },
};
main(spec, import.meta.url);
