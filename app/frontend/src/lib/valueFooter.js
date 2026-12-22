import { valuedLine } from './buildNext.js';

// REQ-481: a page shows a calculated dollar amount when a run value has a total or a use case is valued. "Not calculated" is no number.
export const hasRunTotals = (value) => Boolean(value?.totals?.length);
// G17: the totals reply lists the newest runs in `runs` and the older listed ones in `more_runs`; a run card reads its value from either.
export const runValueIn = (reply, sid) => {
  const mine = [...(reply?.runs || []), ...(reply?.more_runs || [])].filter((r) => String(r?.session_id) === String(sid));
  return (mine.find((r) => hasRunTotals(r.run_value)) || mine.find((r) => r.run_value))?.run_value || null;
};
export const anyRunValue = (reply) => hasRunTotals(reply?.all) || [...(reply?.runs || []), ...(reply?.more_runs || [])].some((r) => hasRunTotals(r.run_value));
export const anyValued = (byId) => Object.values(byId || {}).some(valuedLine);
