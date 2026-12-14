// Shared in-page probe for the three walkdevissues rows: sign-in comes from the walk context; every call is made from the page so the App sees the person.
export async function inPage(page, fn, arg) { return page.evaluate(fn, arg); }
export const defaultsAndSessions = async (page) => page.evaluate(async () => {
  const get = async (p) => { const r = await fetch(p); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status, j }; };
  const d = (await get('/api/defaults')).j || {};
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
  const s = await get(`/api/inspire/sessions?${q}`);
  const list = Array.isArray(s.j) ? s.j : s.j?.sessions || [];
  return { db: d.inspireDatabase, wh: d.warehouseId, q, sessionsStatus: s.status, ids: list.slice(0, 10).map((x) => x.session_id ?? x.id) };
});
