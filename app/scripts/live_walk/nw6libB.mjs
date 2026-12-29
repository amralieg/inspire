export const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
export const texts = async (page, sel) => (await page.locator(sel).allInnerTexts()).map(clean);
export const appears = (page, sel, ms) => page.locator(sel).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);
export async function until(page, fn, ms = 20000, stepMs = 1000) {
  for (let t = 0; ; t += stepMs) { const v = await fn(); if (v || t >= ms) return v; await page.waitForTimeout(stepMs); }
}
export const QUALITY_COUNT = /^\d+ of \d+ use (?:cases meet|case meets) your [\w ]+ bar$/i;
export const WORKING_STATUS = /^(Starting|Waiting|Running|Quiet|Stopping|Finishing|Completed)\b/;
export const INTERNAL_PAGE_ID = /\b(?:page|chart)\s+n\d+_u\d+\b|\bn\d{2}[-_]u\d{2}\b/i;
export const RELEASE_TAG = /^v\d\.\d\.\d(?:-rc\.\d+)?$/;
export const OFF_TOPIC_LEAD = 'Sorry, I can only help with questions about this use case.';

export function ignoreEvents(page, re) {
  for (const [event, read] of [['console', (m) => m.text()], ['pageerror', (e) => e.message]]) {
    const old = page.listeners(event); page.removeAllListeners(event);
    for (const fn of old) page.on(event, (x) => { if (!re.test(String(read(x)))) fn(x); });
  }
}

export async function askGenie(page, question) {
  const log = '.msg--genie'; const before = (await page.locator(log).count());
  const box = page.getByLabel('Your question').first();
  await box.fill(question); await box.press('Enter');
  const done = await until(page, async () => (await page.locator(log).count()) > before && !(await page.locator(`${log} .dots`).count()), 60000);
  if (!done) return '';
  return clean(await page.locator(log).last().innerText());
}

export const plainWordsProblems = (t) => [/__\w+/.test(t) && 'a "__" name is shown', /companion/i.test(t) && '"companion" is shown', /asks? for an? (?:chart|KPI|graph|plot|number tile)/i.test(t) && '"asks for a chart" wording is shown'].filter(Boolean);
