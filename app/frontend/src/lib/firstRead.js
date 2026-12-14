// REQ-806 (C75 fix806o): a Review opened by its link (#/review/<run>) asks for the run's results as soon as the App knows its database,
// while the Review page code still downloads; the Review takes that answer instead of asking again. Kept once, for READ_KEPT_MS.
const READ_KEPT_MS = 30000;
const kept = new Map();

export const reviewReadQuery = (inspireDb, warehouseId, sessionId) => {
  const q = new URLSearchParams({ inspire_database: inspireDb, warehouse_id: warehouseId });
  if (sessionId) q.set('session_id', sessionId);
  return q;
};

export function startRead(apiFetch, url, now = Date.now()) {
  const asked = apiFetch(url);
  asked.catch(() => {});
  kept.set(url, { at: now, asked });
}

// The answer started for this url, or a fresh read when none was started (or it is too old).
export function readOnce(apiFetch, url, now = Date.now()) {
  const got = kept.get(url);
  kept.delete(url);
  return got && now - got.at < READ_KEPT_MS ? got.asked : apiFetch(url);
}
