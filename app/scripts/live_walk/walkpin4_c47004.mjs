// REQ-C47-004 (walkpin4): in a generated MVP App, a suggestion chip of Ask Genie is answered, never refused as off topic.
// Opens the App, opens Ask Genie, presses the first suggestion chip, waits for the answer in the conversation log.
import { checks, main } from './rowwalk.mjs';
const PENDING = /Reading your question|so far|answers usually take|Thinking|Working on/i; // progress text, never an answer
const OFF = 'Sorry, I can only help with questions about this use case.';
export const spec = {
  id: 'REQ-C47-004', title: 'Generated MVP: a suggestion chip is answered, not refused as off topic', needs: [],
  route: () => '/',
  async steps(page, a) {
    await page.waitForTimeout(4000);
    if (!(await page.locator('aside[aria-label="Ask Genie"]').count())) {
      const open = page.getByRole('button', { name: /Ask Genie/ }).first();
      await open.click({ timeout: 15000 }); await page.waitForTimeout(2500);
    }
    const chip = page.locator('aside[aria-label="Ask Genie"] button.sugg').first();
    await chip.waitFor({ state: 'visible', timeout: 30000 });
    a.chip = (await chip.innerText()).trim();
    await chip.click();
    const log = page.locator('aside[aria-label="Ask Genie"] [role=log]');
    for (let i = 0; i < 28; i++) { // up to 140 s
      await page.waitForTimeout(5000);
      a.log = (await log.innerText().catch(() => '')).replace(/\s+/g, ' ');
      const after = a.log.split(a.chip).slice(1).join(' ').trim();
      if (a.log.includes(OFF) || (after.length > 40 && !PENDING.test(after))) break;
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.chip, 'no suggestion chip offered');
    c.ok(a.log && a.log.includes(a.chip), 'the chip question is not in the conversation');
    c.ok(!(a.log || '').includes(OFF), `the chip was refused as off topic: ${OFF}`);
    const after = (a.log || '').split(a.chip).slice(1).join(' ').trim();
    c.ok(after.length > 40 && !PENDING.test(after), `no finished answer to the chip after 140 s: ${after.slice(0, 120)}`);
    console.log(`CHIP "${a.chip}" ANSWER ${after.slice(0, 160)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
