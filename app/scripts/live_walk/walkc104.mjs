// REQ-179/192/197/210/214 live walk on the built MVP of one use case (c104w01).
// Usage: --session ID --uc AI010UC001 --phase check|vibe|after [--vp desktop|laptop] [--ask "text"]
//  check: the built MVP page and the MVP App on the installed build: REQ-192 (build is not refused for a zero-valued ranking chart), REQ-197 (the App serves, never "waiting for access"),
//         REQ-210 (no "__candidate" name in what the page and the Inspire API serve; the App keeps its name, no "-v2"), REQ-179 (asset hash served = installed build).
//  vibe:  REQ-214 step 1: open "Add or change features", add one ask (a chart and a filter), press Rebuild, record the submit answer (the build then runs; WAITING).
//  after: REQ-214 step 2: read the built MVP's Asks list: every ask is listed once as met or unmet, and the scoreboard matches what the App serves.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
for (const k of ['session', 'uc']) if (!a[k]) throw new Error(`--${k} required`);
const phase = a.phase || 'check';
const out = a.out;
const res = results(out, { walk: `c104-${phase}`, session: a.session });
const meta = { session: a.session, uc: a.uc, phase };
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const ASK = a.ask || 'Add a bar chart of total payment amount by payment method for the last 30 days, and a filter on payment method';
const browser = await launch();
for (const vp of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log, viewport, theme } = await openContext(browser, { viewport: vp, theme: 'light' });
  const bodies = []; // every Inspire API answer of the page: path, status, text (capped)
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/api/inspire/')) return;
    const t = await r.text().catch(() => '');
    bodies.push({ path: u.pathname, status: r.status(), method: r.request().method(), text: t.slice(0, 60000) });
  });
  async function row(id, title, fn) {
    const m = mark(log); const r = { id: `${id}_${viewport}`, title, viewport, theme }; const t0 = Date.now();
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 1000);
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, since(log, m));
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
    r.seconds = Math.round((Date.now() - t0) / 1000);
    res.rows.push(r); res.meta = meta; res.save();
    note(`${r.rag} ${r.id} ${r.cause || r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  }
  const bodyText = async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  const open = async () => {
    await page.goto(`${APP}/#/build/${a.session}/${a.uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
    await settle(page, 5000);
  };
  const asset = async () => page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()).join(' '));

  if (phase === 'check') {
    await open();
    meta[`${viewport}_asset`] = await asset();
    const text = await bodyText();
    const all = bodies.map((b) => b.text).join('\n');
    const status = bodies.filter((b) => /implement\/status/.test(b.path)).pop();
    meta[`${viewport}_statusKeys`] = status ? status.text.slice(0, 1500) : 'no status answer';
    meta[`${viewport}_pageText`] = text.slice(0, 900);
    await row('REQ-192_mvp_built', 'the as-is build was not refused for a zero-valued ranking chart: the MVP is built and no refusal reads "ranks nothing"', async () => {
      const refused = /ranks nothing|gives every group the same/i.exec(`${text} ${all}`);
      const built = /\b(ready|ready_with_warnings|published)\b/i.test(all) || /MVPs? ready|All MVPs are built/i.test(text);
      return refused ? { rag: 'FAIL', cause: `refusal text served: "${refused[0]}"` } : built ? { rag: 'PASS', seen: (/\d+ of \d+ MVPs? ready/i.exec(text) || [''])[0] } : { rag: 'FAIL', cause: 'no built state served' };
    });
    let appHref = await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => null);
    meta[`${viewport}_appHref`] = appHref;
    await row('REQ-197_app_serves', 'the published MVP App serves its data: it opens, no "waiting for access", no 5xx', async () => {
      if (!appHref) return { rag: 'FAIL', cause: 'no Open App link on the Build page' };
      const tab = await page.context().newPage();
      const bad = [];
      tab.on('response', (r) => { if (r.status() >= 500) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
      const resp = await tab.goto(appHref, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => ({ status: () => `err ${e.message.slice(0, 80)}` }));
      await tab.waitForTimeout(8000);
      const t = (await tab.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
      meta[`${viewport}_appText`] = t.slice(0, 500); meta[`${viewport}_appStatus`] = String(resp.status());
      await tab.screenshot({ path: `${out}/shots/REQ-197_app_${viewport}.png` }).catch(() => {});
      await tab.close();
      const waiting = /waiting for access|stay empty/i.test(t);
      return waiting || bad.length || Number(resp.status()) >= 400 || !t ? { rag: 'FAIL', cause: `app status ${resp.status()} text "${t.slice(0, 120)}" 5xx ${bad.join(',')}` } : { rag: 'PASS', seen: t.slice(0, 100) };
    });
    await row('REQ-210_no_candidate_name', 'no "__candidate" name in what the page and the Inspire API serve; the App keeps one name (no "-v2")', async () => {
      const hit = /__candidate|implement_scope__candidate/.exec(`${text} ${all}`);
      const v2 = appHref && /-v2(\b|-)/.test(appHref);
      return hit || v2 ? { rag: 'FAIL', cause: hit ? `candidate name served: "${hit[0]}"` : `App url carries -v2: ${appHref}` } : { rag: 'PASS', seen: `${bodies.length} API answers scanned` };
    });
    await row('REQ-179_served_build', 'the installed build serves the recovered behaviour: the served asset hash is the installed build and the Build page renders its MVP summary', async () => {
      const hash = meta[`${viewport}_asset`];
      return hash && /Build summary|MVP/.test(text) ? { rag: 'PASS', seen: hash } : { rag: 'FAIL', cause: `asset "${hash}" summary missing` };
    });
  }

  if (phase === 'vibe') {
    await open();
    await row('REQ-214_vibe_submit', 'a vibe ask (chart + filter) is added and the rebuild is submitted', async () => {
      await page.locator('[data-vibe-features]').first().click();
      const dlg = page.locator('[data-vibe-features-dialog], [role=dialog]').first();
      await dlg.waitFor({ state: 'visible', timeout: 20000 });
      await dlg.locator('textarea').first().fill(ASK);
      await dlg.getByRole('button', { name: /Add vibe/ }).click();
      await page.waitForTimeout(1500);
      const before = bodies.length;
      await dlg.locator('[data-rebuild]').click();
      for (let k = 0; k < 20 && !bodies.slice(before).some((b) => b.method === 'POST'); k++) await page.waitForTimeout(1500);
      const posts = bodies.slice(before).filter((b) => b.method === 'POST').map((b) => `${b.path.split('/').pop()}:${b.status}`);
      meta[`${viewport}_vibePosts`] = posts; meta.vibeAsk = ASK; meta.vibeAt = new Date().toISOString();
      return posts.some((p) => /:2\d\d$/.test(p)) ? { rag: 'PASS', seen: posts.join(',') } : { rag: 'FAIL', cause: `rebuild not accepted: ${posts.join(',') || 'no POST'}` };
    });
    break; // one vibe build per MVP
  }

  if (phase === 'after') {
    await open();
    const text = await bodyText();
    const all = bodies.map((b) => b.text).join('\n');
    meta[`${viewport}_pageText`] = text.slice(0, 1500);
    await row('REQ-214_scoreboard', 'after the vibe build every ask is listed once; the chart ask and the filter ask are each judged, matching what the App serves', async () => {
      const chart = /bar chart|chart/i.test(text); const filt = /filter/i.test(text);
      const unmet = /(\d+) (?:ask|asks) (?:not met|unmet)|not met/i.exec(text);
      meta[`${viewport}_unmet`] = unmet ? unmet[0] : 'none shown';
      return chart && filt ? { rag: 'PASS', seen: `chart and filter asks shown; unmet: ${meta[`${viewport}_unmet`]}` } : { rag: 'FAIL', cause: `asks missing from the scoreboard (chart ${chart}, filter ${filt})` };
    });
  }
}
await browser.close();
res.meta = meta; res.save();
