// Shared by the value wizard row walks (REQ-650, REQ-651, REQ-653): open the value dialog on the first use case of a Review session and visit its pages.
// Read only: never presses Accept and save.
import { UC_SELECT } from './walkpick.mjs';

export async function openValueDialog(page, a) {
  await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
  if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
  await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
  const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
  const recalc = d.getByRole('button', { name: /^Recalculate$/ });
  if (await recalc.count()) await recalc.click();
  await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
  return d;
}

// Calls visit(d, pageName) on every wizard page in turn (Next until it is gone or disabled), at most 16 pages.
export async function eachPage(page, d, visit) {
  for (let i = 0; i < 16; i++) {
    await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
    const name = await d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
    await visit(d, name);
    const nx = d.getByRole('button', { name: /^Next$/ });
    if (!(await nx.count())) break;
    await nx.waitFor({ state: 'visible', timeout: 20000 });
    for (let t = 0; t < 120 && await nx.isDisabled(); t++) await page.waitForTimeout(1000);
    if (await nx.isDisabled()) break;
    const before = await d.innerText();
    await nx.click();
    for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
    await page.waitForTimeout(1500);
  }
}
