// W7 step runner. Usage: node rc10a_w7_run.mjs <hashRoute> <tag> '<actions JSON array>'
// Actions: click:<exact text> | btn:<role button name> | btnpart:<button name contains> | role:<role>|<name> | fill:<placeholder>=<value>
//          dump:<chars> | grep:<regex> | shot:<name> | wait:<ms> | count:<text> | eval:<js> | download:<button name> (saves file to OUT/downloads)
// Read-only unless WRITE=1 (writes are only the App's own buttons).
import { openSession } from './lib.mjs';
import { mkdirSync } from 'node:fs';
const APP = 'https://inspire-cust-rehearsal-3642885996758754.14.azure.databricksapps.com';
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10c_rehearsal';
const [route, tag, actsJson] = [process.argv[2], process.argv[3], process.argv[4] || '[]'];
const acts = JSON.parse(actsJson);
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: process.env.WRITE !== '1', outDir: OUT });
const { page } = s;
await page.goto(APP + '/' + route, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(Number(process.env.WAIT || 25000));
const vis = (loc) => loc.filter({ visible: true }).first();
const body = () => page.locator('body').innerText();
for (const a of acts) {
  const i = a.indexOf(':');
  const kind = a.slice(0, i), arg = a.slice(i + 1);
  try {
    if (kind === 'click') await vis(page.getByText(arg, { exact: true })).click({ timeout: 15000 });
    else if (kind === 'clickpart') await vis(page.getByText(arg)).click({ timeout: 15000 });
    else if (kind === 'btn') await vis(page.getByRole('button', { name: arg, exact: true })).click({ timeout: 15000 });
    else if (kind === 'btnpart') await vis(page.getByRole('button', { name: arg })).click({ timeout: 15000 });
    else if (kind === 'role') { const [r, n] = arg.split('|'); await vis(page.getByRole(r, { name: n })).click({ timeout: 15000, force: true }); }
    else if (kind === 'selby') { const [lab, opt] = arg.split('|'); await page.getByLabel(lab).selectOption({ label: opt }); await page.waitForLoadState('networkidle').catch(() => {}); }
    else if (kind === 'fill') { const [ph, v] = arg.split('='); await vis(page.getByPlaceholder(ph)).fill(v); }
    else if (kind === 'dump') console.log('--- DUMP ---\n' + (await body()).slice(0, Number(arg) || 3000));
    else if (kind === 'grep') { const t = await body(); const re = new RegExp(arg, 'gi'); const hits = [...t.matchAll(re)].map((m) => t.slice(Math.max(0, m.index - 120), m.index + 160).replace(/\n+/g, ' | ')); console.log(`GREP ${arg}: ${hits.length} hit(s)`); hits.slice(0, 6).forEach((h) => console.log('  ~ ' + h)); }
    else if (kind === 'count') { const n = await page.getByText(arg, { exact: false }).filter({ visible: true }).count(); console.log(`COUNT "${arg}" = ${n}`); }
    else if (kind === 'shot') await page.screenshot({ path: `${OUT}/shots/${tag}_${arg}.png` });
    else if (kind === 'kbd') { for (const part of arg.split('|')) { if (part.startsWith('text:')) await page.keyboard.type(part.slice(5)); else await page.keyboard.press(part); } }
    else if (kind === 'xy') { const [x, y] = arg.split(',').map(Number); await page.mouse.click(x, y); }
    else if (kind === 'wait') await page.waitForTimeout(Number(arg));
    else if (kind === 'eval') console.log('EVAL ' + JSON.stringify(await page.evaluate(arg)).slice(0, 3000));
    else if (kind === 'download') {
      mkdirSync(`${OUT}/downloads`, { recursive: true });
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 240000 }), vis(page.getByRole('button', { name: arg })).click({ timeout: 15000 })]);
      const path = `${OUT}/downloads/${dl.suggestedFilename()}`;
      await dl.saveAs(path);
      console.log('DOWNLOAD saved ' + path);
    }
    else console.log('UNKNOWN ACTION ' + a);
    console.log('OK ' + a);
  } catch (e) {
    console.log('FAILED ' + a + ' :: ' + String(e.message).split('\n')[0].slice(0, 300));
    await page.screenshot({ path: `${OUT}/shots/${tag}_FAIL_${kind}.png` }).catch(() => {});
  }
  await page.waitForTimeout(Number(process.env.STEP_WAIT || 1500));
}
console.log('BLOCKED', s.blocked.length, JSON.stringify(s.blocked.slice(0, 5)), 'PAGEERR', JSON.stringify(s.pageErrors.slice(0, 3)));
await s.close();
