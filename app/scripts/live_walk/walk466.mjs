// REQ-466: the generated Excel keeps none of the columns Amr dropped and has no Quality Bar / Foundations sheets (CSV is the agent export, covered by a10_ports_test). Generates the Excel from the demo Review in the real dialog, reads the saved/downloaded file's ID cells.
import { checks, main } from './rowwalk.mjs';
import { openDialog, assetsOf, readXlsx, DEMO } from './c104lib.mjs';
export const spec = {
  id: 'REQ-466', title: 'Generated Excel has none of the dropped columns and no Quality Bar or Foundations sheet', route: () => DEMO,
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
    const c = checks(); const sheets = a.x?.sheets || []; const s = a.x?.[sheets[0]] || {};
    const DROPPED = ['Quality', 'Meets your quality bar', 'Elite Score', 'Quality Score', 'Best-of-Best Score', 'Priority', 'Value', 'Feasibility', 'What we serve', 'How it works', 'Where the value comes from', 'Business Priority Alignment', 'Strategic Goals Alignment', 'Tables Involved', 'Data Foundations', 'Primary Table', 'Suggested Grouping', 'Record Level', 'Result Database', 'Priority Reasons', 'Quality Reasons', 'Below Bar Reason', 'Coverage Pick Reason', 'Has Genie Code', 'Has Databricks AI', 'Best of Best', 'Best of Best Reason', 'Key Measure', 'Elite Status', 'Verdict', 'Decision', 'Decision Owner', 'Decision Cadence', 'KPI', 'Value Driver', 'Evidence Columns', 'Join Path', 'Build Path', 'Red-Team Note', 'Notebook', 'Notebook link'];
    const present = (s.headers || []).filter((h) => DROPPED.includes(h));
    c.ok(present.length === 0, `dropped columns present in the Excel: ${present.join(' | ')}`);
    c.ok(!sheets.some((n) => /quality bar|foundations/i.test(n)), `sheets ${sheets.join(' | ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
