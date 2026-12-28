// REQ-226 (Critical): the Permission Required dialog says who receives the grant (the App's audience or identity), never the old
// "<group> opens this App ... Ask your workspace admin" wording. Usage: --session <id>. Both viewports, one shot per viewport REQ-226_<vp>.png.
// Not exercised (no Permission Required control on the page) is FAIL with that reason, never PASS.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

export const SCREENS = ['desktop', 'laptop'];

// Pure check over the dialog text (a node test can drive it).
export function checkCopy({ shown, text }) {
  if (!shown) return ['no Permission Required control or dialog on the page: the grantee copy was not exercised'];
  const failures = [];
  if (/opens this App|so it needs/i.test(text)) failures.push('old grantee wording "<group> opens this App / so it needs" is shown');
  const grants = [...text.matchAll(/\bTO\s+`([^`]+)`/g)].map((m) => m[1]);
  if (!grants.length) failures.push('dialog shows no GRANT ... TO `<principal>` statement, so the grantee cannot be read');
  const why = text.match(/These commands give ([^\n]+?) read access/);
  if (why && grants.length && !grants.includes(why[1].trim())) failures.push(`copy names "${why[1].trim()}" but the GRANT targets ${grants.join(', ')}`);
  return failures;
}

export async function run(argv = process.argv.slice(2)) {
  const a = args(argv);
  if (!a.session) throw new Error('--session required');
  const res = results(a.out, { walk: 'req226', session: a.session });
  const browser = await launch();
  let red = 0;
  for (const viewport of SCREENS) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const row = { id: `REQ-226_${viewport}`, viewport, title: 'Permission Required dialog names the grantee correctly' };
    const m = mark(log);
    let shown = false; let text = '';
    try {
      await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
      let open = page.locator('[data-permission-open], button:has-text("Permission Required")').first();
      if (!(await open.count())) { await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 8000); open = page.locator('[data-permission-open], button:has-text("Permission Required")').first(); }
      if (await open.count()) { await open.click(); await settle(page, 2000); shown = true; text = await page.locator('[role=dialog]:visible').last().innerText().catch(() => ''); }
      row.page = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 600);
      row.dialog = text.replace(/\n+/g, ' / ').slice(0, 1200);
      row.failures = checkCopy({ shown, text });
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    row.shot = `shots/REQ-226_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` }).catch(() => {});
    Object.assign(row, since(log, m));
    row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} ${row.failures.join(' | ')}`);
    res.rows.push(row); res.save();
    await context.close();
  }
  await browser.close();
  process.exit(red ? 1 : 0);
}

if (process.argv[1] && process.argv[1].endsWith('walk226.mjs')) run();
