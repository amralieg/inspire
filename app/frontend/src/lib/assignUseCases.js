// REQ-587 G4 (App side): match the person's own use cases to the plan's domains and tables.
// POST /api/inspire/usecases/assign answers { use_cases: [{ ref, domain, tables, reason }] }; this writes `domain`, `tables` and `reason`
// onto each draft.use_cases entry, the fields runPlanner.js maps by. A use case the data cannot support keeps domain null and no tables.
import { makeApiPostJson } from './apiClient.js';

export const ASSIGN_ROUTE = '/api/inspire/usecases/assign';
export const UNPLACED_REASON = 'No supporting data';

const unplaced = (u) => ({ ...u, domain: null, tables: [], reason: UNPLACED_REASON });

export function applyAssignment(useCases, answer) {
  const byRef = new Map((Array.isArray(answer?.use_cases) ? answer.use_cases : []).map((a) => [a.ref, a]));
  return useCases.map((u) => {
    const a = byRef.get(u.ref);
    const tables = Array.isArray(a?.tables) ? a.tables : [];
    return a && a.domain && tables.length ? { ...u, domain: a.domain, tables, reason: a.reason || '' } : unplaced(u);
  });
}

// Resolves to the new draft.use_cases list; the caller does setDraft({ use_cases }). `post` defaults to the signed-in JSON post.
export async function assignUseCases({ draft, settings, post }) {
  const useCases = Array.isArray(draft?.use_cases) ? draft.use_cases : [];
  const domains = Array.isArray(draft?.domains) ? draft.domains : [];
  if (!useCases.length) return [];
  if (!domains.length) return useCases.map(unplaced);
  const send = post || makeApiPostJson({ token: settings?.token, databricksHost: settings?.databricksHost });
  const answer = await send(ASSIGN_ROUTE, {
    use_cases: useCases.map(({ ref, text }) => ({ ref, text })),
    domains: domains.map((d) => ({ name: d.name, tables: d.tables || [], subdomains: d.subdomains || [] })),
  });
  return applyAssignment(useCases, answer);
}
