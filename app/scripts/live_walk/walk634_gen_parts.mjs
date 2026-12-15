// REQ-445 / REQ-092: a generated App opens in Genie mode (the Screen button reads aria-pressed=false). The data rows live on the Screen tab, so
// the data rows of walk634_gen.mjs (T-APP-03, T-APP-04) switch to it first.
export const SCREEN_BTN = '[data-mode-switch] [data-mode="screen"]';
export const ROW_SEL = 'tbody tr, [role=row]:not([role=columnheader]), [data-record]';
// click the Screen button when the App is in Genie mode; resolves true when a click was needed, false when already on Screen or no switch exists
export async function toScreen(page, settle) {
  const b = page.locator(SCREEN_BTN).first();
  if (!(await b.count())) return false;
  if ((await b.getAttribute('aria-pressed')) === 'true') return false;
  await b.click({ timeout: 10000 }); await settle(page, 3000); return true;
}
