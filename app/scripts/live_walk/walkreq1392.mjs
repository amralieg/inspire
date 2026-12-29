// REQ-1392: install with the wizard skipped, per cell grant the App SP access on a fixture catalog: each access cell shows the right accessible/unreadable state and the served assets hash matches.
// Usage: --catalog C --schema S --accessible C.S.T1,C.S.T2 --unreadable C.S.T3 [--expect index-HASH.js]. Two viewports from rowwalk.
import { main, servedAssets } from './rowwalk.mjs';
import { wizardTo, unreadableFacts, unreadableProblems, gridRow, csv, clean } from './walknw.mjs';
export const spec = {
  id: 'REQ-1392', title: 'Access cells: accessible tables tickable, unreadable ones marked, assets hash matches', needs: ['catalog', 'schema', 'accessible', 'unreadable', 'expect'],
  route: () => '/#/home',
  async steps(page, a) {
    await wizardTo(page, a, 'data');
    const ok = [];
    for (const t of csv(a.accessible)) { const r = gridRow(page, t); ok.push({ t, listed: await r.count() > 0, ticks: await r.getByRole('checkbox').count(), text: clean(await r.innerText().catch(() => '')) }); }
    const bad = [];
    for (const t of csv(a.unreadable)) bad.push({ t, f: await unreadableFacts(page, t) });
    a.facts = { ok, bad, assets: await servedAssets(page) };
  },
  async expect(_p, a) {
    const f = a.facts || { ok: [], bad: [], assets: [] }; const out = [];
    for (const o of f.ok) { if (!o.listed) out.push(`accessible table ${o.t} not listed`); else if (!o.ticks) out.push(`accessible table ${o.t} cannot be ticked: ${o.text}`); else if (/No access/.test(o.text)) out.push(`accessible table ${o.t} shows No access`); }
    for (const b of f.bad) out.push(...unreadableProblems(b.f, b.t));
    if (!f.assets.some((s) => s.includes(String(a.expect)))) out.push(`served assets ${f.assets.join(',')} do not include ${a.expect}`);
    return out;
  },
};
main(spec, import.meta.url);
