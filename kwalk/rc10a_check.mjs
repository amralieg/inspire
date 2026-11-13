// rc10a: 3 headless checks on a published MVP App. Usage: node rc10a_check.mjs <AppUrl> <slug>
import { openSession } from './lib.mjs';
const APP = process.argv[2];
const SLUG = process.argv[3];
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_mvp';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: OUT });
const { page } = s;
const res = { app: APP, check1_no_page_errors: null, check2_rows: null, check3_genie: null, notes: [] };
await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(15000);
await page.screenshot({ path: `${OUT}/${SLUG}_home.png` });
const bodyText = await page.locator('body').innerText().catch(() => '');
res.bodyPreview = bodyText.slice(0, 400).replace(/\n+/g, ' | ');
res.check1_pageErrors = s.pageErrors.slice(0, 5);
res.check1_no_page_errors = s.pageErrors.length === 0;
const rows = await page.locator('table tbody tr, [role="row"]').count();
res.check2_rows_count = rows;
res.check2_rows = rows > 1;
const genieBtn = page.getByRole('button', { name: /Ask Genie|Genie/i }).filter({ visible: true });
const genieTab = page.getByText(/Ask Genie/i).filter({ visible: true });
res.genie_controls = { buttons: await genieBtn.count(), text: await genieTab.count() };
if (await genieTab.count()) {
  await genieTab.first().click({ timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const input = page.getByRole('textbox').filter({ visible: true }).first();
  if (await input.count()) {
    await input.fill('How many rows are there?');
    await input.press('Enter');
    await page.waitForTimeout(40000);
  }
  await page.screenshot({ path: `${OUT}/${SLUG}_genie.png` });
  const after = await page.locator('body').innerText().catch(() => '');
  res.check3_genie = /\d/.test(after.slice(-1500));
  res.genie_tail = after.slice(-600).replace(/\n+/g, ' | ');
} else {
  res.check3_genie = false;
  res.notes.push('no Ask Genie control on this App');
}
res.pageErrorsAfter = s.pageErrors.slice(0, 5);
console.log(JSON.stringify(res, null, 1));
await s.close();
