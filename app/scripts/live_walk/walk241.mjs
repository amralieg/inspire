// REQ-241: after a keep-previous publish (v6 live, v7 side App) the Build page says Live: v6 and Side App: v7 (not live yet), and the App's Versions panel marks v6 Live and v7 not live.
// Usage: --session <run id> --uc <use case id> --live <live version> --side <side version>. The use case's history must hold a built row whose App was kept (kept.assets lists the live App).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-241', title: 'Keep-previous: Build page and Versions panel name the kept App as live and the newest as a side App', needs: ['session', 'uc', 'live', 'side'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page) {
    await page.locator('[data-asset-tile="job"] [data-tile-versions]').first().waitFor({ timeout: 45000 });
    await page.locator('[data-asset-tile="job"] [data-tile-versions]').first().click();
    await page.locator('[data-mvp-panel="job"]').waitFor({ timeout: 15000 });
    await page.locator('[data-app-live]').first().waitFor({ timeout: 15000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    const text = async (sel) => (await page.locator(sel).first().textContent({ timeout: 5000 }).catch(() => '')).trim();
    c.ok((await text('[data-app-live]')) === `Live: v${a.live}`, `Build page live line is "${await text('[data-app-live]')}", expected "Live: v${a.live}"`);
    c.ok((await text('[data-app-side]')) === `Side App: v${a.side} (not live yet)`, `Build page side line is "${await text('[data-app-side]')}", expected "Side App: v${a.side} (not live yet)"`);
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/build_REQ-241.png` }).catch(() => {});
    await page.keyboard.press('Escape');
    await page.locator('[data-asset-tile="app"] [data-tile-versions]').first().click({ timeout: 15000 }).catch(() => c.ok(false, 'no App tile Versions control'));
    const versions = page.locator('[data-mvp-panel="app"]').getByRole('region', { name: 'Versions', exact: true });
    if (!(await c.visible(versions.locator('[data-live-version]'), 'the App Versions panel shows no Live version'))) return c.failures;
    c.ok((await versions.locator('[data-live-version]').getAttribute('data-version')) === String(a.live), `Versions panel Live is not v${a.live}`);
    const side = versions.locator('[data-side-version]');
    c.ok((await side.count()) === 1 && (await side.getAttribute('data-version')) === String(a.side), `Versions panel side App is not v${a.side}`);
    c.ok(!((await side.textContent().catch(() => '')) || '').includes('Live'), 'the side App is labelled Live');
    return c.failures;
  },
};
main(spec, import.meta.url);
