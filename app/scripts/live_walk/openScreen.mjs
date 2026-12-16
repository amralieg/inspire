// A generated App lands in Genie full-screen (no table). Switch to the Screen view before looking for rows; no-op when already there or when the page has no mode switch.
export async function openScreen(page, ms = 2500) {
  const b = page.locator('[data-mode="screen"]').first();
  if (!(await b.count())) return false;
  if ((await b.getAttribute('aria-pressed')) !== 'true') { await b.click(); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(ms); }
  return true;
}
