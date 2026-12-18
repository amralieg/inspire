// REQ-028/029/030/043/044/053: Ask Genie on a built MVP App, six rows per viewport (1440x900, 1280x800). Usage: --app is the generated App (WALK_APP); optional --page PAGE_ID.
// Row = PASS only with no failure and no console/page error or 4xx/5xx during the row. Shots: shots/<REQ>_<viewport>.png. Neutral: no names are baked in.
import * as lib from './walklib.mjs';
import { SCREENS } from './rowwalk.mjs';
import { judgeHeads } from './genieheads.mjs';

const Q = ['How many records need attention, and which is first?', 'Show a table of 5 customer records with their name, match score and status.', 'Which record should I fix first?'];
const LEAK = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?:\/[\w.-]+){2,}|Traceback|site-packages|\.py\b/i;

async function ask(page, q) {
  const n = await page.locator('.msg--genie').count();
  const input = page.getByLabel('Your question');
  await input.fill(q);
  await page.getByRole('button', { name: 'Send' }).click();
  await page.locator('.msg--genie').nth(n).waitFor({ timeout: 30000 });
  const last = page.locator('.msg--genie').nth(n);
  await last.locator('.dots').waitFor({ state: 'detached', timeout: 240000 }).catch(() => {});
  await last.locator('.cursor').waitFor({ state: 'detached', timeout: 60000 }).catch(() => {}); // typing animation: the table fills in until the cursor goes
  await page.waitForTimeout(1500);
  await last.locator('.msg-t table thead th').first().scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); // header row in view for the shot
  const text = (await last.innerText()).replace(/\s+/g, ' ').trim();
  const heads = (await last.locator('.msg-t table thead th, .msg-t [role=columnheader]').allInnerTexts()).map((h) => h.trim()).filter(Boolean);
  const rows = await last.locator('tbody tr').count();
  const sugg = await last.locator('[data-next-step]').allInnerTexts();
  const offers = await last.locator('[data-offer] button').allInnerTexts();
  return { q, text, heads, rows, sugg, offers, el: last };
}

export async function walk(viewport, a, out) {
  const browser = await lib.launch();
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const rows = [];
  const info = {};
  // REQ-1157: a 400 on /api/records/compare can fire before the REQ-030 row starts; keep every reply of the whole viewport walk so the row reports its message.
  const cmp = [];
  context.on('response', (resp) => { if (resp.url().includes('/api/records/compare') && resp.status() >= 400) cmp.push({ status: resp.status(), url: resp.url() }); });
  let m = lib.mark(log);
  const row = async (id, title, fn) => {
    const r = { id: `${id}_${viewport}`, viewport, title, failures: [], notes: [] };
    const mk = lib.mark(log);
    try { await fn(r); } catch (e) { r.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 240)}`); }
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, lib.since(log, mk));
    r.rag = !r.failures.length && !r.consoleErrors?.length && !r.pageErrors?.length && !r.badResponses?.length ? 'PASS' : 'FAIL';
    console.log(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} notes=${r.notes.join(' | ').slice(0, 600)} console=${r.consoleErrors?.length} bad=${(r.badResponses || []).join(',')}`);
    rows.push(r);
  };
  try {
    await page.goto(lib.APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 4000);
    info.app = await page.evaluate(async () => { const r = await fetch('/api/app'); return { status: r.status, body: (await r.text()).slice(0, 6000) }; });
    console.log('API_APP', info.app.status, info.app.body.slice(0, 1500));
    let pid = a.page;
    try { const j = JSON.parse(info.app.body.length < 6000 ? info.app.body : '{}'); pid = pid || j.pages?.[0]?.id; } catch { /* partial */ }
    if (!pid) { const mm = /"pages":\s*\[\s*\{\s*"id":\s*"([^"]+)"/.exec(info.app.body); pid = mm && mm[1]; }
    info.pid = pid;
    console.log('PAGE', pid, 'URL', page.url(), 'BODY', (await page.locator('body').innerText()).slice(0, 400).replace(/\s+/g, ' '));
    if (info.app.status >= 400) throw new Error(`GET /api/app answered ${info.app.status} (C80-MVPAPP-500)`);
    await page.goto(`${lib.APP}/#/${encodeURIComponent(pid)}/genie`, { waitUntil: 'domcontentloaded' });
    await lib.settle(page, 3000);
    const ans = [];
    await row('REQ-043', 'Ask Genie is on and answers 3 questions', async (r) => {
      r.failures.push(...((await page.getByLabel('Your question').isDisabled().catch(() => true)) ? ['Ask Genie is off or input missing'] : []));
      if (r.failures.length) return;
      for (const q of Q) { const x = await ask(page, q); ans.push(x); r.notes.push(`Q:${q} -> ${x.text.slice(0, 160)}`); if (x.text.length < 30 || /could not answer|error|something went wrong/i.test(x.text)) r.failures.push(`weak answer to "${q}": ${x.text.slice(0, 160)}`); }
    });
    await row('REQ-028', 'Answers are short and specific, lists as tables', async (r) => {
      if (!ans.length) { r.failures.push('no answers from REQ-043'); return; }
      const first = ans[0], list = ans[1];
      const sentences = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean).length;
      r.notes.push(`sentences q1=${sentences(first.text)} chars q1=${first.text.length}; q2 rows=${list.rows} heads=${list.heads.join('|')}`);
      r.failures.push(...(first.text.length > 600 ? [`q1 answer is ${first.text.length} chars, not very short`] : []));
      r.failures.push(...(list.rows < 2 ? [`q2 (a list) shows ${list.rows} table rows, not a table`] : []));
    });
    await row('REQ-053', 'Answer table headers in plain words', async (r) => {
      const heads = ans.flatMap((x) => x.heads); r.notes.push(`headers: ${[...new Set(heads)].join('|')}`);
      r.failures.push(...judgeHeads(heads));
    });
    await row('REQ-029', 'Fix this shows option buttons, Confirm card', async (r) => {
      const x = ans[2] || await ask(page, Q[2]);
      const offers = await page.locator('[data-offer] button').allInnerTexts();
      r.notes.push(`offer buttons: ${offers.join('|')}`);
      if (!offers.length) { const y = await ask(page, 'Fix this: mark the first record as done'); r.notes.push(`retry: ${y.text.slice(0, 200)} offers=${y.offers.join('|')}`); }
      const btn = page.locator('[data-offer] button', { hasText: /done|resolve|mark/i }).first();
      if (!(await btn.count())) { r.failures.push('no option buttons (mark done etc.) after "fix this"'); return; }
      await btn.click(); await page.waitForTimeout(3000);
      const card = await page.locator('[data-confirm], .ag-confirm, [data-offer-ask]').count();
      r.notes.push(`confirm/ask card elements: ${card}`);
      if (!card) r.failures.push('clicking an option showed no Confirm card');
    });
    await row('REQ-030', 'Next-step chips change the page', async (r) => {
      let chips = page.locator('[data-next-step]');
      if (!(await chips.count())) { const y = await ask(page, 'Show me the records with the highest value at stake on the page'); r.notes.push(`asked: ${y.text.slice(0, 120)}`); chips = page.locator('[data-next-step]'); }
      const n = await chips.count(); r.notes.push(`next-step chips: ${n}`);
      if (!n) { r.failures.push('no next-step chips shown'); return; }
      const before = page.url(); const body0 = (await page.locator('main').first().innerText().catch(() => '')).length;
      await chips.last().click(); await page.waitForTimeout(5000);
      await page.waitForTimeout(500); for (const c of cmp) r.notes.push(`compare reply ${c.status} ${new URL(c.url).search.slice(0, 200)} -> ${await page.evaluate((u) => fetch(u, { credentials: 'same-origin' }).then((x) => x.text()), c.url).then((t) => t.slice(0, 300), (e) => `replay failed ${e.message}`)}`);
      const done = await page.locator('[data-next-done], [data-view]').count();
      r.notes.push(`after click: url changed=${page.url() !== before} confirm-text=${done}`);
      if (page.url() === before && !done) r.failures.push('clicking a next-step chip changed neither the page nor showed a done note');
    });
    await row('REQ-044', 'Genie forced off: plain sentence, no UUID or path', async (r) => {
      // Force Genie off on the live App by rewriting the /api/app payload: space disabled, note carries a UUID, a path and a traceback.
      await page.route('**/api/app', async (route) => {
        const resp = await route.fetch(); let j; try { j = await resp.json(); } catch { return route.fulfill({ response: resp }); }
        const note = 'Genie off: space 01ef2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b failed in /opt/venv/lib/python3.11/site-packages/x.py\nTraceback (most recent call last):\n  File "/opt/venv/app.py", line 3';
        const off = (g) => g && typeof g === 'object' ? { ...g, enabled: false, agent: false, note } : g;
        j.genie = off(j.genie); if (Array.isArray(j.pages)) j.pages = j.pages.map((p) => ({ ...p, genie: off(p.genie) }));
        await route.fulfill({ response: resp, json: j });
      });
      await page.route('**/api/genie/status*', (route) => route.fulfill({ json: { mode: 'off', note: 'Genie off: space 01ef2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b in /opt/venv/x.py' } }));
      await page.goto(`${lib.APP}/#/${encodeURIComponent(pid)}/genie`, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' });
      await lib.settle(page, 4000);
      const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      const panel = (await page.locator('aside[aria-label="Ask Genie"], .genie').first().innerText().catch(() => body)).replace(/\s+/g, ' ');
      r.notes.push(`panel text: ${panel.slice(0, 300)}`);
      const input = await page.getByLabel('Your question').count() ? await page.getByLabel('Your question').isDisabled() : null;
      r.notes.push(`input disabled=${input}`);
      if (input !== true && !/off|not available|isn.t set up|turned off/i.test(panel)) r.failures.push('Genie did not show as off after forcing it off');
      if (LEAK.test(body)) r.failures.push(`off text leaks: ${LEAK.exec(body)[0]}`);
    });
  } catch (e) { console.log('FATAL', e.message); rows.push({ id: `ALL_${viewport}`, viewport, rag: 'FAIL', failures: [`harness: ${e.message.slice(0, 300)}`], notes: [] }); }
  await browser.close();
  return rows;
}

async function main() {
  const a = lib.args(); const res = lib.results(a.out, { walk: 'walkgenie', title: 'Ask Genie on MVP' });
  for (const v of SCREENS) res.rows.push(...(await walk(v, a, a.out)));
  res.save();
  process.exit(res.rows.some((r) => r.rag !== 'PASS') ? 1 : 0);
}
main();
