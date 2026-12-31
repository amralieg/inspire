// REQ-599: the Build MVP wizard defaults the App to per-user access (each viewer signs in as themselves), never the shared service principal.
// Opens the demo from Home, its Review page, Build MVP on the first use case, steps the wizard (never pressing Build it Now), and reads the access line.
// Usage: no extra args (demo), or --session <id of a finished Discover run on the App>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-599', title: 'Build MVP wizard: App access defaults to per-user', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    if (a.session) { // a finished Discover run on this App (rows offer Build MVP)
      await page.evaluate((h) => { location.hash = h; }, `#/review/${a.session}`); await page.waitForTimeout(6000);
    } else {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 20000 });
    await page.waitForTimeout(4000);
    const m = /^#\/demo\/([^/]+)/.exec(await page.evaluate(() => location.hash));
    if (!m) throw new Error('demo did not open');
    await page.evaluate((h) => { location.hash = h; }, `#/demo/${m[1]}/review`);
    }
    // The demo run has every MVP built, so rows read Open MVP: tick the first row and open the wizard from the bulk bar ("Build MVP for 1") (ValueBulkBar.jsx).
    const rowBtn = page.getByRole('button', { name: /^(Re)?build MVP$/i }).first();
    if (await rowBtn.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false)) await rowBtn.click();
    else {
      await page.getByRole('checkbox', { name: /^Select (?!all$)/i }).first().check({ timeout: 30000, force: true });
      await page.getByRole('button', { name: /^Build MVP for \d+/i }).first().click({ timeout: 20000 });
    }
    const dlg = page.locator('[role=dialog]').first();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    // The wizard loads the use case and its steps first (spinner text): wait for it to settle before reading, else the first read sees only the spinner and the loop ends.
    await page.waitForFunction(() => { const d = document.querySelector('[role=dialog]'); return d && !/Loading the/i.test(d.innerText); }, null, { timeout: 90000 }).catch(() => {});
    a.texts = [];
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(1500);
      a.texts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' '));
      const adv = dlg.getByRole('button', { name: /who sees which rows|advanced/i });
      for (let k = 0; k < await adv.count(); k++) await adv.nth(k).click({ timeout: 2000 }).catch(() => {});
      a.texts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' '));
      const next = dlg.getByRole('button', { name: /^(next|continue|looks good|skip)/i }).first();
      if (!(await next.count()) || !(await next.isEnabled().catch(() => false))) break;
      await next.click({ timeout: 4000 }).catch(() => {});
    }
    a.checked = await dlg.locator('input[type=radio]:checked').evaluateAll((els) => els.map((e) => (e.closest('label')?.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 120))).catch(() => []);
    console.log('ACCESS_TEXT', a.texts.filter((t) => /who sees|signs in as|same rows|own rows/i.test(t)).map((t) => (t.match(/.{0,80}(who sees|signs in as|same rows|own rows).{0,120}/i) || [''])[0]).join(' || '));
    console.log('CHECKED', JSON.stringify(a.checked));
  },
  async expect(page, a) {
    const c = checks(); const texts = a.texts || []; const all = texts.join(' ');
    c.ok(/each person sees only their own rows|each person signs in as themselves|opens as each viewer/i.test(all), 'REQ-599: wizard never shows the per-user (each viewer) access wording');
    c.ok(!/everyone sees the same rows/i.test(texts.filter((t) => /who sees which rows/i.test(t)).map((t) => (t.match(/who sees which rows.{0,80}/i) || [''])[0]).join(' ')), 'REQ-599: access line reads shared rows');
    return c.failures;
  },
};
main(spec, import.meta.url);
