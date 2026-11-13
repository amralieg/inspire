// W1 probe for rc.1 live MVP proof. Read-only: opens the App, saves a screenshot, lists visible controls.
// Usage: node rc1_w1_probe.mjs <appUrl> <outDir>
import { openSession } from './lib.mjs';

const [appUrl, outDir = new URL('./runs/rc1_w1', import.meta.url).pathname] = process.argv.slice(2);
if (!appUrl) throw new Error('usage: node rc1_w1_probe.mjs <appUrl> [outDir]');

const s = await openSession({ appUrl, profile: 'my-uae', readonly: true, outDir });
try {
  await s.page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await s.page.waitForTimeout(8000);
  await s.page.screenshot({ path: `${outDir}/probe_home.png`, fullPage: true });
  const names = await s.page.getByRole('button').allInnerTexts();
  console.log(JSON.stringify({ url: s.page.url(), buttons: names.slice(0, 60), pageErrors: s.pageErrors, blocked: s.blocked }, null, 1));
} finally {
  await s.close();
}
