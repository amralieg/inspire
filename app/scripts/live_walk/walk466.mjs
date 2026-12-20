// REQ-466: the generated Excel has none of the dropped columns (Quality, Elite Score, Priority, Value, Feasibility, ...) and no Quality Bar / Foundations sheet. Generates the Excel from the demo Review in the real dialog and reads the downloaded file's headers and sheet names.
import { checks, main } from './rowwalk.mjs';
import { openDialog, assetsOf, readXlsx, DEMO } from './c104lib.mjs';
export const DROPPED = ['Quality', 'Meets your quality bar', 'Elite Score', 'Quality Score', 'Best-of-Best Score', 'Value', 'Feasibility', 'What we serve', 'How it works', 'Where the value comes from', 'Business Priority Alignment', 'Strategic Goals Alignment', 'Tables Involved', 'Data Foundations', 'Primary Table', 'Data-filter columns', 'Suggested Grouping', 'Record Level', 'Result Database', 'Priority Reasons', 'Quality Reasons', 'Below Bar Reason', 'Coverage Pick Reason', 'Has Genie Code', 'Best of Best', 'Best of Best Reason', 'Key Measure', 'Elite Status', 'Verdict', 'Decision', 'Decision Owner', 'Decision Cadence', 'KPI', 'Value Driver', 'Evidence Columns', 'Join Path', 'Build Path', 'Red-Team Note'];
// REQ-610/REQ-656 (decided): Score and Priority are kept columns and the default Excel is 17 columns plus levels, so the floor is 15, not the 34 of the first REQ-466 pick.
export const MIN_HEADERS = 15;
export const spec = {
  id: 'REQ-466', title: 'Excel carries none of the dropped columns and sheets', needs: ['session'],
  route: (a) => (a.session ? `/#/review/${a.session}` : DEMO), // the demo is read-only (generate saves nothing): generating files needs a real session (--session)
  async steps(page, a) {
    a.assets = await assetsOf(page);
    const posts = []; page.on('response', async (r) => { if (r.request().method() === 'POST' && /docs/.test(r.url())) posts.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    const dialog = await openDialog(page);
    const dump = async (n) => console.log('DLG ' + n + ' ' + JSON.stringify((await dialog.innerText()).slice(0, 500)));
    await dump('first');
    // keep only Excel: untick the other kinds if they are ticked
    for (const k of ['PDF', 'PowerPoint', 'Word', 'Infographic']) { const cb = dialog.getByRole('checkbox', { name: new RegExp(k, 'i') }).first(); if (await cb.count() && await cb.isChecked().catch(() => false)) await cb.click().catch(() => {}); }
    for (let i = 0; i < 12; i += 1) { const g = dialog.getByRole('button', { name: /Generate \d+ files?/ }); if (await g.count()) break; await dialog.getByRole('button', { name: /^Next/ }).click(); }
    await dump('last');
    await dialog.getByRole('button', { name: /Generate \d+ files?/ }).click();
    const dl = page.getByRole('button', { name: /^Download .*\.xlsx/ }).first();
    await dl.waitFor({ timeout: 180000 });
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), dl.click()]);
    const p = await download.path(); const { readFileSync } = await import('node:fs');
    a.x = readXlsx(readFileSync(p)); a.posts = posts;
    console.log('STATE ' + JSON.stringify({ x: a.x, posts }));
  },
  async expect(page, a) {
    const c = checks(); const s = a.x?.['Use cases'] || a.x?.[a.x?.sheets?.[0]] || {};
    const heads = (s.headers || []).map((h) => String(h).trim().toLowerCase());
    c.ok(heads.length >= MIN_HEADERS, `Use cases sheet has ${heads.length} headers (expected at least ${MIN_HEADERS})`);
    const hit = DROPPED.filter((d) => heads.includes(d.toLowerCase()));
    c.ok(hit.length === 0, `dropped columns still present: ${hit.join(', ')}`);
    c.ok(!heads.some((h) => /notebook/.test(h)), 'a Notebook column is present');
    const bad = (a.x?.sheets || []).filter((n) => /quality bar|foundations/i.test(n));
    c.ok(bad.length === 0, `dropped sheets present: ${bad.join(', ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
