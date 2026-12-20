// REQ-1253 row R04: pressing "All Good, Build it Now" twice at once starts one build.
// Usage: --session <id> [--viewport desktop|laptop] [--nth N: which Build MVP row, default 0 (use a different row per viewport: a started build turns its row into Building)].
// Steps: open Review, Build MVP on row N, step the wizard to its last step, press Build it Now twice in the same tick (two clicks dispatched in the page), count answers of /implement/submit.
// Expect: exactly one answer is 2xx and none is a second 2xx; a second press is either not sent (button disabled) or refused with 409.
import { main } from './rowwalk.mjs';
import { recordSessionStatus } from './assetLedger.mjs';

const FINAL = /All Good, Build it Now/;
const answers = [];

export const spec = {
  id: 'REQ1253_R04', title: 'A double Build it Now press starts one build', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    answers.length = 0;
    page.on('response', (r) => { if (r.url().includes('/api/inspire/implement/submit') && r.request().method() === 'POST') answers.push(r.status()); });
    const btn = page.getByRole('button', { name: /^Build MVP/ });
    await btn.first().waitFor({ state: 'visible', timeout: 90000 });
    await btn.nth(Number(a.nth) || 0).click();
    const dlg = page.locator('[role=dialog]');
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const final = dlg.getByRole('button', { name: FINAL });
    for (let k = 0; k < 14 && !(await final.count()); k++) {
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => dlg.getByText('Create a new App').first().click()); await page.waitForTimeout(1500); }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    await final.first().waitFor({ state: 'visible', timeout: 20000 });
    await final.first().evaluate((el) => { el.click(); el.click(); });
    for (let w = 0; w < 40 && !answers.length; w++) await page.waitForTimeout(500);
    await page.waitForTimeout(6000); // a second answer, if any, arrives within this window
    await recordSessionStatus(page, { session: a.session }).catch(() => []); // REQ-1534: the build this press started is torn down with the walk
  },
  async expect() {
    const ok = answers.filter((s) => s >= 200 && s < 300).length;
    const f = [];
    if (!answers.length) f.push('no answer to /implement/submit: the build never started');
    if (ok !== 1) f.push(`${ok} builds started (answers ${answers.join(',')}), expected exactly one`);
    console.log(`R04 answers=${answers.join(',') || 'none'}`);
    return f;
  },
};
main(spec, import.meta.url);
