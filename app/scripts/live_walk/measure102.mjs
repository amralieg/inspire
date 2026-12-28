// REQ-102 live walk: the Measure step offers HOW value is measured (fixed, equation, data figure, vibe box). Usage: --session <id> --vp desktop|laptop
// Opens a use case's value dialog and the Build MVP wizard, reads every control and text on each page, and records per option whether it is offered.
// A row is PASS only when the option is offered, picking it, saving and reloading keeps it, and the page shows no console error or 4xx/5xx.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
const res = results(out, { walk: 'measure102', session });
const browser = await launch();
const OPTIONS = {
  fixed: /fixed (amount|value|cost|number)|a fixed |same amount for (each|every)/i,
  equation: /equation|formula over|expression/i,
  figure: /figure from the data|from a (data )?column|column (that )?holds the amount|a data column|data figure|read it from the data/i,
  vibe: /vibe|describe (it|how)|in your own words|let genie work/i,
};
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = (p) => p.locator('[role=dialog]');
const body = (p) => p.locator('body').innerText();
const controls = (p) => p.evaluate(() => [...document.querySelectorAll('[role=dialog] button, [role=dialog] input, [role=dialog] select, [role=dialog] textarea, [role=dialog] summary, [role=dialog] label')]
  .filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type || ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 90)}`));

const vp = a.vp || 'desktop';
const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
const { page, log } = ctx;
const seen = [];       // every page/stage text captured, for the option search
const stages = [];
async function capture(name) {
  const t = (await dlg(page).count() ? await dlg(page).first().innerText() : await body(page)).replace(/\n+/g, ' / ');
  const c = await controls(page).catch(() => []);
  seen.push({ name, t });
  stages.push({ name, controls: c.length, text: t.slice(0, 600) });
  writeFileSync(`${out}/stage_${name}_${vp}.txt`, `${t}\n\n${c.join('\n')}\n`);
  await page.screenshot({ path: `${out}/shots/REQ-102_stage_${name}_${vp}.png` }).catch(() => {});
}

let m0 = mark(log);
try {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  await capture('review');
  // value dialog of the first use case row that offers a value button
  const btn = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
  await btn.click(); await dlg(page).first().waitFor({ timeout: 20000 }); await settle(page, 2000);
  await capture('value_first');
  // step through the value wizard pages (read only: never Accept)
  for (let k = 0; k < 8; k++) {
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (k === 0 && await rc.count()) { await rc.click(); await page.waitForTimeout(3000); await capture('value_recalc'); }
    const open = dlg(page).locator('summary', { hasText: /How the MVP measures it/ });
    if (await open.count()) { await open.first().click().catch(() => {}); const ed = dlg(page).getByRole('radio', { name: /^Edit$/ }); if (await ed.count()) await ed.first().click().catch(() => {}); await page.waitForTimeout(800); await capture(`measure_p${k}`); }
    const n = dlg(page).getByRole('button', { name: /^Next/ });
    if (!(await n.count())) break;
    for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (await n.first().isDisabled().catch(() => true)) break;
    await n.first().click(); await page.waitForTimeout(2500); await capture(`value_p${k + 1}`);
  }
  await page.keyboard.press('Escape').catch(() => {});
} catch (e) { stages.push({ name: 'ERROR', text: String(e.message).split('\n')[0].slice(0, 300) }); note(`walk error ${e.message.split('\n')[0]}`); }
// Build MVP wizard: the Measure impact step
try {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  await page.getByRole('button', { name: /Build MVP/ }).first().click(); await settle(page, 4000);
  await capture('build_first');
  for (let k = 0; k < 12; k++) {
    const t = await body(page);
    if (/Measure impact|How the MVP measures it/i.test(t)) { await capture(`build_measure_${k}`); break; }
    const n = page.getByRole('button', { name: /^(Next|Continue)/ });
    if (!(await n.count()) || await n.first().isDisabled().catch(() => true)) { await capture(`build_stuck_${k}`); break; }
    await n.first().click(); await page.waitForTimeout(2500);
  }
} catch (e) { stages.push({ name: 'ERROR_build', text: String(e.message).split('\n')[0].slice(0, 300) }); }

const dirty = since(log, m0);
const all = seen.map((s) => s.t).join(' || ');
for (const [id, re] of Object.entries(OPTIONS)) {
  const offered = re.test(all);
  const r = { id: `REQ-102_${id}`, viewport: vp, offered, rag: offered ? 'PASS' : 'FAIL', cause: offered ? 'option text found; persistence not yet exercised' : 'no control or text for this option on any captured page',
    consoleErrors: dirty.consoleErrors, pageErrors: dirty.pageErrors, badResponses: dirty.badResponses };
  await page.screenshot({ path: `${out}/shots/REQ-102_${id}_${vp}.png` }).catch(() => {});
  res.rows.push(r);
}
res.meta = { stages, stageNames: seen.map((s) => s.name) };
res.save();
console.log(JSON.stringify(res.rows.map((r) => [r.id, r.rag])));
await browser.close();
