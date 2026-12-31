// REQ-574: Overview > Documents > Infographic: download the SVG of all use cases and of each use case, check it is real SVG with shapes.
// Usage: --session <id>   (read-only: only downloads)
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';

const a = args();
const out = a.out;
if (!a.session) throw new Error('--session required');
const res = results(out, { walk: 'svg574', session: a.session });
const browser = await launch();
const visible = async (loc, ms = 30000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save();
  console.log(`${r.rag} ${id} ${viewport} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}

async function grab(page, click) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), click()]);
  const path = `${out}/${d.suggestedFilename().replace(/[^\w.-]+/g, '_')}`;
  await d.saveAs(path);
  const { readFileSync } = await import('node:fs');
  const t = readFileSync(path, 'utf8');
  return { name: d.suggestedFilename(), size: t.length, isSvg: /<svg[\s>]/.test(t), shapes: (t.match(/<(path|rect|circle|line|polygon|ellipse)\b/g) || []).length, texts: (t.match(/<text\b/g) || []).length };
}

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  await row(ctx, 'S01_open', 'Review > Overview > Documents shows the Infographic card', async () => {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.getByRole('checkbox', { name: UC_SELECT }), 60000);
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    await visible(page.locator('[data-overview-infographic]'));
    return { clicks: ['tab Overview', 'panel Documents'] };
  });
  await row(ctx, 'S02_all', 'Download the infographic of all use cases (SVG)', async () => {
    const f = await grab(page, () => page.locator('[data-infographic=all]').click());
    return { clicks: ['Download the infographic of all use cases'], file: f, rag: f.isSvg && f.shapes > 5 && /\.svg$/i.test(f.name) ? 'PASS' : 'FAIL' };
  });
  const opts = await page.locator('[data-infographic-pick] option').evaluateAll((l) => l.map((o) => ({ v: o.value, t: o.textContent })).filter((o) => o.v !== ''));
  for (const [i, o] of opts.entries()) {
    await row(ctx, `S03_uc${i + 1}`, `Download the infographic of ${o.t} (SVG)`, async () => {
      await page.locator('[data-infographic-pick]').selectOption(o.v);
      const f = await grab(page, () => page.locator('[data-infographic=one]').click());
      return { clicks: [`pick ${o.t}`, 'Download the infographic of the chosen use case'], file: f, rag: f.isSvg && f.shapes > 5 && /\.svg$/i.test(f.name) && f.name.includes('infograph') ? 'PASS' : 'FAIL' };
    });
  }
  await ctx.context.close();
}
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
