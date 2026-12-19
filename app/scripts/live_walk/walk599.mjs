// REQ-599: the Build MVP wizard defaults the App to per-user access (each viewer signs in as themselves), never the shared service principal.
// Opens the Review page of a real finished run (--session), Build MVP on the first use case, steps the wizard (never pressing Build it Now), and reads the access line.
// Usage: --session <finished run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-599', title: 'Build MVP wizard: App access defaults to per-user', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    // The demo review is read-only (no select boxes, no bulk bar), so the walk opens a real finished run: --session <id> (route below).
    // A run with no MVP built has Build MVP rows; one with every MVP built reads Open MVP: tick the first row and open the wizard from the bulk bar ("Build MVP for 1") (ValueBulkBar.jsx).
    const rowBtn = page.getByRole('button', { name: /^(Re)?build MVP$/i }).first();
    if (await rowBtn.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false)) await rowBtn.click();
    else {
      await page.getByRole('checkbox', { name: /^Select /i }).first().check({ timeout: 60000 });
      await page.getByRole('button', { name: /^Build MVP for \d+/i }).first().click({ timeout: 20000 });
    }
    const dlg = page.locator('[role=dialog]').first();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    a.texts = [];
    for (let i = 0; i < 60; i++) {
      await page.waitForTimeout(1500);
      a.texts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' '));
      const adv = dlg.getByRole('button', { name: /who sees which rows|advanced/i });
      for (let k = 0; k < await adv.count(); k++) await adv.nth(k).click({ timeout: 2000 }).catch(() => {});
      a.texts.push((await dlg.innerText().catch(() => '')).replace(/\s+/g, ' '));
      const next = dlg.getByRole('button', { name: /^(next|continue|looks good|skip)/i }).first();
      if (!(await next.count()) || !(await next.isEnabled().catch(() => false))) { if (/Loading the (steps|use case)/i.test(a.texts[a.texts.length - 1])) continue; break; } // the wizard loads its steps first: wait, do not stop
      await next.click({ timeout: 4000 }).catch(() => {});
    }
    console.log('WIZARD_LAST', (a.texts[a.texts.length - 1] || '').slice(0, 700));
    console.log('WIZARD_BUTTONS', JSON.stringify(await dlg.getByRole('button').allInnerTexts().catch(() => [])).slice(0, 400));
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
