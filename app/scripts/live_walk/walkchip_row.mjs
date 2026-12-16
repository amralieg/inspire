// REQ-C47-004 walkchip3, step 2: click every Ask chip of a generated MVP App and check none is answered with the off-topic refusal.
// Usage (the MVP App URL is --app of submit_walk.py): submit_walk.py --app <MVP_APP_URL> ... walkchip_row.mjs NAME -- --out DIR
// Chips: the page's suggested questions ([data-question]), the Ask Genie panel chips (.sugg: kind question and fixed agent chips).
import { main } from './rowwalk.mjs';

export const REFUSAL = 'Sorry, I can only help with questions about this use case.';
const ASKED_MS = 120000;

// Pure: an answer is settled once the log holds text and no progress line ("Reading your question...") (REQ-C47-004).
export const PENDING = /Reading your question|so far: answers usually take/i;
export const answerSettled = (text) => !!String(text || '').trim() && !PENDING.test(text);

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
    const log = page.getByRole('log', { name: 'Genie conversation' });
    for (const q of labels) {
      // The chips are only shown on an empty chat: start a new chat before every chip after the first.
      if (a.answers.length) {
        await page.getByRole('button', { name: 'New chat' }).first().click().catch(() => {});
        await page.waitForTimeout(1500);
      }
      const chip = page.locator('.sugg, [data-question]').filter({ hasText: q }).first();
      if (!(await chip.count()) || (await chip.isDisabled().catch(() => true))) { a.answers.push({ q, text: '', skipped: true }); continue; }
      await chip.click();
      let text = '';
      for (let t = 0; t < ASKED_MS; t += 2000) {
        await page.waitForTimeout(2000);
        text = await log.innerText().catch(() => '');
        if (answerSettled(text)) break;
      }
      a.answers.push({ q, text: text.slice(-1500), settled: answerSettled(text) });
    }
  },
  async expect(page, a) {
    const failures = [];
    if (!a.chips?.length) failures.push('no Ask chip found on the App');
    for (const x of a.answers || []) if (x.skipped) failures.push(`chip not clickable: ${x.q}`);
    for (const x of a.answers || []) if (!x.skipped && x.settled === false) failures.push(`chip not answered within ${ASKED_MS / 1000}s: ${x.q}`);
    for (const q of refusedChips(a.answers || [])) failures.push(`chip refused as off topic: ${q}`);
    return failures;
  },
};
main(spec, import.meta.url);
