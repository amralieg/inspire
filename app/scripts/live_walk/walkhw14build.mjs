// hw14r4 build-page walk (REQ-101): open #/build/<session> of a session holding a failed MVP at both viewports; the page must show the plain
// failure reason and the options (Try again, Change choices, Build it without the App). Prints TEXT (page words), CLICK (failed row opened) and PASS/FAIL.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { ownOf } from './dataProbe.mjs';

const a = args();
const sessions = String(a.sessions || '').split(',').filter(Boolean);
const res = results(a.out, { walk: 'hw14build' });
const words = (p) => p.innerText('body').then((t) => t.replace(/\s+/g, ' ')).catch(() => '');
const browser = await launch();
let red = 0;
for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 3000);
  for (const s of sessions) {
    const id = `build_${s}_${vp}`;
    let clicked = '';
    let txt = '';
    const own = await ownOf(log, async () => {
      await page.goto(`${APP}/#/build/${s}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
      txt = await words(page);
      const failed = page.getByText(/failed|not published/i).first();
      if (await failed.count()) { clicked = (await failed.innerText().catch(() => '')).slice(0, 80); await failed.click({ timeout: 5000 }).catch(() => {}); await settle(page, 3000); txt += ' || AFTER CLICK || ' + await words(page); }
    });
    // The verdict reads the Build failed banner itself (not the progress card's raw status line): its own reason sentence and its own options.
    const banner = page.locator('section[aria-label="Build failed"]').first();
    const bannerText = (await banner.count()) ? (await banner.innerText().catch(() => '')).replace(/\s+/g, ' ') : '';
    if (bannerText) await banner.scrollIntoViewIfNeeded().catch(() => {});
    await page.screenshot({ path: `${a.out}/shots/${id}.png` }).catch(() => {});
    console.log(`BANNER ${id} ${bannerText.slice(0, 900)}`);
    console.log(`TEXT ${id} ${txt.slice(0, 1800)}`);
    console.log(`CLICK ${id} ${JSON.stringify(clicked)}`);
    const reason = /^The build (failed|stopped)\b/.test(bannerText) && bannerText.replace(/^The build (failed|stopped)/, '').trim().length > 20;
    const options = ['Try again', 'Change', 'without the App'].filter((w) => bannerText.includes(w));
    const clean = !(own.consoleErrors || []).length && !(own.badResponses || []).length;
    const ok = clean && reason && options.length >= 2; if (!ok) red++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${id} console=${(own.consoleErrors || []).length} bad=${(own.badResponses || []).join(',')} reason=${reason} options=${options.join('|')}`);
    res.rows.push({ id, viewport: vp, shot: `shots/${id}.png`, reason, options, ...own });
  }
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
