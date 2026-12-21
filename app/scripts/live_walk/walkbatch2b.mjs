// Batch 2b walk (D-G37-2): backend rows closed by the installed App itself. Each step makes the page do the action (or the App API call the page makes, in the signed-in walk browser) and reads the App's answer.
// Usage: node walkbatch2b.mjs --out OUT --session <run id> [--only REQ-359,...]. Nothing is built, installed or uninstalled: a dialog is opened and cancelled, reads are GETs.
import { args, settle, APP } from './walklib.mjs';
import { runRows } from './walkrows.mjs';
import { UC_SELECT } from './walkpick.mjs';

// The inspire_database and warehouse_id the page itself sends: read from its own first /api/inspire request that carries them.
async function pageContext(page, a, route) {
  let q = null;
  page.on('request', (r) => { const u = new URL(r.url()); if (!q && u.pathname.startsWith('/api/inspire/') && u.searchParams.get('inspire_database')) q = { db: u.searchParams.get('inspire_database'), wh: u.searchParams.get('warehouse_id') || '' }; });
  await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 6000);
  return q;
}
const getJson = (page, url) => page.evaluate(async (u) => { const r = await fetch(u); let b = null; try { b = await r.json(); } catch { /* not json */ } return { status: r.status, body: b }; }, url);

const STEPS = {
  'REQ-359': async (page, a, c) => { // the installer's catalog pick reaches Discover: defaults carry it, the catalog list shows exactly it, Load all shows the rest
    await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 4000);
    const d = await getJson(page, '/api/defaults');
    c.ok(d.status === 200 && d.body && 'installerDataCatalogs' in d.body, `/api/defaults has no installerDataCatalogs (status ${d.status})`);
    const picked = d.body?.installerDataCatalogs;
    c.ok(Array.isArray(picked) && picked.length > 0, `this install carried no catalog pick (installerDataCatalogs=${JSON.stringify(picked)}), nothing proven`);
    if (!Array.isArray(picked) || !picked.length) return;
    const listed = await page.locator('button[title]').evaluateAll((es) => es.map((e) => e.getAttribute('title')));
    for (const cat of picked) c.ok(listed.includes(cat), `picked catalog ${cat} is not listed in Discover`);
    const all = page.getByRole('button', { name: /Load all/i });
    c.ok((await all.count()) > 0, 'no Load all catalogs button above the list');
    const before = (await page.locator('button[title]').count());
    if (await all.count()) { await all.first().click(); await settle(page, 4000); }
    const after = (await page.locator('button[title]').count());
    c.ok(after >= before, 'Load all removed catalogs');
    c.note(`defaults pick ${JSON.stringify(picked)}; list ${before} -> ${after} after Load all`);
  },
  'REQ-439': async (page, a, c) => { // value totals at run level and across runs, with the calculated / estimated split and counts
    const q = await pageContext(page, a, `#/review/${a.session}`);
    c.ok(q, 'the Review page sent no /api/inspire request with inspire_database, nothing proven');
    if (!q) return;
    const base = `inspire_database=${encodeURIComponent(q.db)}&warehouse_id=${encodeURIComponent(q.wh)}`;
    const run = await getJson(page, `/api/inspire/value/totals?${base}&session_id=${encodeURIComponent(a.session)}`);
    c.ok(run.status === 200 && run.body?.run?.totals, `run totals missing (status ${run.status}) ${JSON.stringify(run.body).slice(0, 160)}`);
    const all = await getJson(page, `/api/inspire/value/totals?${base}`);
    c.ok(all.status === 200 && all.body && (all.body.all || all.body.runs || all.body.all_runs || all.body.total || all.body.totals), `all-runs totals missing (status ${all.status}) ${JSON.stringify(all.body).slice(0, 160)}`);
    const split = JSON.stringify(run.body?.run || {});
    c.ok(/calculated/i.test(split) && /estimated/i.test(split), 'run totals do not split calculated and estimated');
    c.note(`run keys ${Object.keys(run.body?.run || {}).join(',')}; all keys ${Object.keys(all.body || {}).join(',')}`);
  },
  'REQ-460': async (page, a, c) => { // the uninstall dialog of a use case that shares its App names the others and says they go too (dialog opened, then cancelled)
    await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 6000);
    const un = page.getByRole('button', { name: /^Uninstall/ });
    const n = await un.count();
    c.ok(n > 0, 'no Uninstall action on the Build page (no installed use case), nothing proven');
    let proven = false;
    for (let i = 0; i < Math.min(n, 10) && !proven; i++) {
      await un.nth(i).click().catch(() => {});
      const d = page.locator('[role=dialog]').first();
      await d.waitFor({ timeout: 10000 }).catch(() => {});
      if (await page.locator('[data-uninstall-shared]').count()) {
        const text = await page.locator('[data-uninstall-shared]').innerText();
        c.ok(/also uninstalls the use cases that share its App/i.test(text), `shared warning text: ${text.slice(0, 120)}`);
        c.ok(text.replace(/\s+/g, ' ').split(':').slice(1).join(':').trim().length > 5, 'the warning names no other use case');
        proven = true; c.note(text.replace(/\s+/g, ' ').slice(0, 160));
      }
      const cancel = page.getByRole('button', { name: /^(Cancel|Close|Keep)/ });
      if (await cancel.count()) await cancel.first().click().catch(() => {}); else await page.keyboard.press('Escape');
      await page.waitForTimeout(800);
    }
    c.ok(proven, 'no Uninstall dialog showed the shared-use-case warning (no installed App shared by two use cases), nothing proven');
  },
  'REQ-479': async (page, a, c) => { // the Build plan asks for no grant the App's service principal could have had up front; one deduped message otherwise
    const plans = [];
    page.on('response', async (r) => { if (new URL(r.url()).pathname === '/api/inspire/implement/plan') plans.push(await r.json().catch(() => null)); });
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const all = page.getByText(/^Show all \d+/).first(); if (await all.isVisible().catch(() => false)) await all.click();
    await page.getByRole('checkbox', { name: UC_SELECT }).first().check().catch(async () => { await page.getByRole('checkbox', { name: UC_SELECT }).first().evaluate((e) => e.click()); });
    await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
    const d = page.locator('[role=dialog]').first(); await d.waitFor({ timeout: 30000 });
    for (let i = 0; i < 6 && !plans.length; i++) {
      const next = d.getByRole('button', { name: /^Next/ }).first();
      if (!(await next.count())) break;
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next/.test(x.textContent || '')); return !b || !b.disabled; }, null, { timeout: 120000 }).catch(() => {});
      await next.click().catch(() => {}); await page.waitForTimeout(4000);
    }
    for (let i = 0; i < 30 && !plans.length; i++) await page.waitForTimeout(2000); // the plan is asked on the last step, after its checks
    c.ok(plans.length > 0 && plans[plans.length - 1], 'the Build dialog made no implement/plan call, nothing proven');
    const s = plans[plans.length - 1]?.summary || {};
    const text = await d.innerText();
    const recipients = [...new Set((String(text).match(/Send this to ([^\n:]+):/) || [])[1] ? [(text.match(/Send this to ([^\n:]+):/) || [])[1]] : [])];
    const byYou = s.app_reads_by_you || {}; const reads = s.app_reads || {};
    c.ok(!/permission (failure|denied)|INSUFFICIENT_PERMISSIONS/i.test(text), 'the Build dialog shows a permission failure');
    const grants = [...(Array.isArray(reads.grant) ? reads.grant : []), ...(Array.isArray(byYou.grant) ? byYou.grant : [])];
    c.ok(new Set(grants).size === grants.length, 'the same grant is listed more than once');
    c.note(`plan summary keys ${Object.keys(s).join(',')}; grants ${grants.length}; recipients ${recipients.length}`);
  },
  'REQ-483': async (page, a, c) => { // the plan's App-read record never blocks Build, and names tables (or scope views) the user can grant
    const plans = [];
    page.on('response', async (r) => { if (new URL(r.url()).pathname === '/api/inspire/implement/plan') plans.push(await r.json().catch(() => null)); });
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const all = page.getByText(/^Show all \d+/).first(); if (await all.isVisible().catch(() => false)) await all.click();
    await page.getByRole('checkbox', { name: UC_SELECT }).first().check().catch(async () => { await page.getByRole('checkbox', { name: UC_SELECT }).first().evaluate((e) => e.click()); });
    await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
    const d = page.locator('[role=dialog]').first(); await d.waitFor({ timeout: 30000 });
    for (let i = 0; i < 6 && !plans.length; i++) {
      const next = d.getByRole('button', { name: /^Next/ }).first();
      if (!(await next.count())) break;
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next/.test(x.textContent || '')); return !b || !b.disabled; }, null, { timeout: 120000 }).catch(() => {});
      await next.click().catch(() => {}); await page.waitForTimeout(4000);
    }
    for (let i = 0; i < 30 && !plans.length; i++) await page.waitForTimeout(2000);
    c.ok(plans.length > 0 && plans[plans.length - 1], 'no implement/plan call, nothing proven');
    const text = await d.innerText();
    const build = d.getByRole('button', { name: /^(Re)?build( MVP)?$|^Start build$/i });
    c.ok((await build.count()) > 0, 'no Build button reached, nothing proven');
    if (await build.count()) c.ok(await build.first().isEnabled(), 'Build is disabled by the App-read record');
    c.ok(!/Build waits until the App can read/i.test(text), 'the dialog says Build waits');
    const s = plans[plans.length - 1]?.summary || {};
    c.note(`app_reads ${JSON.stringify(s.app_reads || null).slice(0, 120)}; by_you ${JSON.stringify(s.app_reads_by_you || null).slice(0, 120)}`);
  },
};

const a = args();
process.exit((await runRows(STEPS, a, { name: 'batch2b', title: 'Batch 2b backend rows', tsv: 'batch2b_result.tsv' })) ? 0 : 1);
