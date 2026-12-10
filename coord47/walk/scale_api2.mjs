// REQ-803 root-cause probe: does /api/run/check cost grow with the number of tables (per-table calls)? sales schema s000, 1/5/10/25/50 explicit tables.
import { args, launch, openContext, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const CAT = 'inspire_kinds_rc7'; const WH = '0ece1cdc84e98661';
const ents = ['orders', 'customers', 'quotes', 'invoices', 'returns', 'leads', 'opportunities', 'territories', 'pricelists', 'commissions'];
const all = ents.flatMap((e) => ['', '_daily', '_history', '_staging', '_summary'].map((k) => `${CAT}.c47_walk_scale_s000.${e}${k}`));
const res = results(out, { walk: 'scale_api2' });
const browser = await launch(); const { context } = await openContext(browser, {}); const R = context.request;
const params = (scope) => ({ '00_business_name': 'Scale Walk Co', '02_inspire_database': `${CAT}._inspire`, '14_session_id': '991000', '15_operation': 'Discover Use Cases', '01_uc_metadata': scope });
async function t(id, fn) { const t0 = Date.now(); let st; let note = ''; try { const r = await fn(); st = r.status(); note = (await r.text()).slice(0, 100); } catch (e) { st = 'ERR'; note = String(e.message).slice(0, 80); }
  const row = { id, seconds: +((Date.now() - t0) / 1000).toFixed(2), status: st, note }; console.log(id, row.seconds, st); res.rows.push(row); res.save(); }
await t('me', () => R.get(APP + '/api/me', { timeout: 120000 }));
await t('me2', () => R.get(APP + '/api/me', { timeout: 120000 }));
for (const n of [1, 5, 10, 25, 50, 1, 50]) await t(`check_${n}_tables`, () => R.post(APP + '/api/run/check', { data: { params: params(all.slice(0, n).join(',')), warehouse_id: WH }, timeout: 120000 }));
await browser.close();
