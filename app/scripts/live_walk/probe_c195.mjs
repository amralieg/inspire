const H = { Authorization: 'Bearer ' + process.env.WALK_TOKEN };
const g = async (p) => (await fetch(process.env.WALK_APP + p, { headers: H })).json();
const d = await g('/api/defaults');
const base = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
const s = await g(`/api/inspire/sessions?${base}&all=1`);
const list = (Array.isArray(s) ? s : s.sessions || []).filter((x) => ['done', 'ready'].includes(String(x.processing_status || '').toLowerCase())).slice(0, 8);
console.log('DB', d.inspireDatabase, 'SESSIONS', list.length);
for (const x of list) {
  const sid = x.session_id;
  const u = await g(`/api/inspire/usecases?${base}&session_id=${sid}`);
  const l = u.usecases || [];
  console.log('UCCOUNT', sid, l.length);
  for (const y of l.filter((z) => /match|lookalike|dedup|entity/i.test(`${z.use_case} ${z.analytics_technique}`))) console.log('UC', sid, y.id, '|', y.use_case, '|', y.analytics_technique);
}
