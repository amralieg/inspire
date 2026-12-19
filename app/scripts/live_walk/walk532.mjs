// REQ-532: the built MVP shell's run sentence follows the page money kind: a gain page never says "could save".
// WALK_APP is the URL of the BUILT MVP App (not the Inspire App). Usage: walk532.mjs --out <dir> [--kind gain|loss|saving]
// Rows: R532_<viewport>: open the MVP home and the Runs page, read every "Latest run"/run sentence; PASS when a run sentence is found and, for a gain page, none says "could save" and one says "with a gain of".
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const kind = a.kind || 'gain';
const res = results(out, { walk: 'walk532', kind });
const browser = await launch();
const meta = {};
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  const m = mark(log); const r = { id: `R532_${viewport}`, title: `Run sentence on the MVP shell follows the money kind (${kind})`, viewport, theme: 'light' };
  try {
    const texts = [];
    for (const route of ['/#/', '/#/runs']) {
      await page.goto(`${APP}${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      texts.push({ route, text: (await page.locator('body').innerText()).replace(/\n+/g, ' / ') });
    }
    const all = texts.map((t) => t.text).join(' || ');
    const sentences = [...all.matchAll(/[^./|]*\bthings? to fix\b[^.|]*\./g)].map((x) => x[0].trim());
    r.sentences = sentences.slice(0, 8); meta[viewport] = texts.map((t) => ({ route: t.route, head: t.text.slice(0, 400) }));
    const couldSave = /could save/i.test(all); const gain = /with a gain of/i.test(all);
    r.couldSave = couldSave; r.gain = gain;
    if (!sentences.length) r.rag = 'FAIL', r.cause = 'no run sentence found on the MVP home or Runs page';
    else if (kind === 'gain') r.rag = !couldSave && gain ? 'PASS' : 'FAIL', r.cause = couldSave ? 'a gain page says "could save"' : gain ? '' : 'no "with a gain of" in the run sentence';
    else r.rag = 'PASS';
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/R532_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.meta = meta; res.save();
  await ctx.context.close();
}
await browser.close();
