// REQ-C47-004 walkchip3, step 2: click every Ask chip of a generated MVP App and check none is answered with the off-topic refusal.
// Usage (the MVP App URL is --app of submit_walk.py): submit_walk.py --app <MVP_APP_URL> ... walkchip_row.mjs NAME -- --out DIR
// Chips: the page's suggested questions ([data-question]), the Ask Genie panel chips (.sugg: kind question and fixed agent chips).
import { main } from './rowwalk.mjs';

export const REFUSAL = 'Sorry, I can only help with questions about this use case.';
const ASKED_MS = 120000;

// Pure: the chips whose answer is the refusal, from [{ q, text }].
export const refusedChips = (answers) => answers.filter((x) => x.text.includes(REFUSAL)).map((x) => x.q);

export const spec = {
  id: 'CHIP01', title: 'Every Ask chip of the MVP App is answered, none refused as off topic', needs: [],
  route: () => '/',
  async steps(page, a) {
    a.answers = [];
    const sugg = page.locator('.sugg:visible, [data-question]:visible');
    const open = page.getByRole('button', { name: /^Ask( Genie)?$/ }).first();
    if (!(await sugg.count()) && (await open.count())) await open.click().catch(() => {});
    await page.waitForTimeout(2000);
    const labels = [...new Set((await sugg.allInnerTexts()).map((t) => t.trim()).filter(Boolean))];
    a.chips = labels;
    for (const q of labels) {
      const chip = page.locator('.sugg, [data-question]').filter({ hasText: q }).first();
      if (!(await chip.count()) || (await chip.isDisabled().catch(() => true))) { a.answers.push({ q, text: '', skipped: true }); continue; }
      await chip.click();
      const log = page.getByRole('log', { name: 'Genie conversation' });
      await page.waitForFunction(() => !document.querySelector('.g-log [aria-busy=true], .g-typing, .g-pending'), null, { timeout: ASKED_MS }).catch(() => {});
      await page.waitForTimeout(4000);
      a.answers.push({ q, text: (await log.innerText().catch(() => '')).slice(-1500) });
    }
  },
  async expect(page, a) {
    const failures = [];
    if (!a.chips?.length) failures.push('no Ask chip found on the App');
    for (const x of a.answers || []) if (x.skipped) failures.push(`chip not clickable: ${x.q}`);
    for (const q of refusedChips(a.answers || [])) failures.push(`chip refused as off topic: ${q}`);
    return failures;
  },
};
main(spec, import.meta.url);
