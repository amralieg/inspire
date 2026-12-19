// REQ-240: a Build MVP preview blocked by a missing source table names the table and offers "Choose a replacement table"; the pick opens the Data step.
// Usage: --session <id of a finished session whose use case has a source table that does not exist> [--viewport desktop|laptop].
// Steps: open Review, Build MVP on row 0, step the wizard to the last step, read the blocked preview, press the pick button.
// Expect: the pick button is visible with its label, Build it Now stays disabled, the missing table is named, the press lands on the Data step.
import { checks, main } from './rowwalk.mjs';

const FINAL = /All Good, Build it Now/;
const PICK = '[data-pick-replacement]';

export const spec = {
  id: 'REQ-240', title: 'Blocked preview offers Choose a replacement table', needs: ['session'],
  // The fixture session names a source table that does not exist, so the App refuses the calls that read it; each refusal is the provoked state (REQ-240), not a defect. Anything else still fails the row.
  expectedBad: ['403 POST /api/inspire/value/case-plan', '400 POST /api/grouping/profile', '400 POST /api/grouping/profile', '400 GET /api/inspire/implement/columns', '400 POST /api/inspire/implement/readiness', '409 POST /api/inspire/implement/plan', '409 POST /api/inspire/implement/plan', '409 POST /api/inspire/implement/plan'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    const btn = page.getByRole('button', { name: /^Build MVP/ });
    await btn.first().waitFor({ state: 'visible', timeout: 90000 });
    await btn.first().click();
    const all = page.locator('[role=dialog]');
    // The pick button shows from step 1, so the loop runs to the last step (Build it Now), where the blocked preview names the table. The wizard is the first dialog; Permission Required and the like open after it. Its header X is also labelled Close, so Close is pressed only inside a later dialog.
    const dlg = all.first();
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    for (let k = 0; k < 14 && !(await dlg.getByRole('button', { name: FINAL }).count()); k++) {
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => dlg.getByText('Create a new App').first().click()); await page.waitForTimeout(1500); }
      if (await all.count() > 1) {
        const close = all.last().getByRole('button', { name: /^(Close|Got it|OK)$/ });
        if (await close.count()) await close.first().click().catch(() => {});
      }
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    await dlg.locator(PICK).first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    const dlg = page.locator('[role=dialog]').first();
    const pick = dlg.locator(PICK);
    if (!(await pick.count())) c.ok(false, `dialog text at the end: ${((await dlg.innerText().catch(() => 'no dialog open')) || '').replace(/\s+/g, ' ').slice(0, 400)}`);
    c.ok(await pick.count() > 0, 'no "Choose a replacement table" button on the blocked preview');
    if (await pick.count()) {
      c.ok((await pick.first().textContent()).trim() === 'Choose a replacement table', 'the pick button label is not "Choose a replacement table"');
      const text = await dlg.innerText();
      c.ok(/missing or not readable/i.test(text) || /c98_m240_gone/.test(text), 'the blocked preview does not name the missing source table');
      const final = dlg.getByRole('button', { name: FINAL });
      c.ok(!(await final.count()) || await final.first().isDisabled(), 'Build it Now is enabled while a source table is missing');
      await pick.first().click(); await page.waitForTimeout(2500);
      const after = await dlg.innerText();
      c.ok(/Table to use for|Data/.test(after) && !(await dlg.locator(PICK).count() && /Review & build/.test(await dlg.locator('[aria-current=step]').innerText().catch(() => ''))), 'the pick did not open the Data step');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
