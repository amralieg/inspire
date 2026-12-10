// b256 (REQ-649): the Find walk reads the catalog as the walker (semunity-walk-sp). If the walker cannot see the tables, that is a fixture error, not a product FAIL.
export const DEFAULT_FIND_CATALOG = 'inspire_01';
const ALL = ['ALL_PRIVILEGES', 'OWNERSHIP'];
// Pure: effective-permissions response -> { ok, have, missing }. b264: the Review step's POST /api/run/check reads every picked table as the walker (LIMIT 0), and BROWSE alone lists tables but 403s there, so the walk needs SELECT (or ALL_PRIVILEGES / owner) on the catalog.
export function grantVerdict(resp) {
  const have = [...new Set((resp?.privilege_assignments || []).flatMap((p) => (p.privileges || []).map((x) => x.privilege)))].sort();
  const ok = have.some((p) => ['SELECT', ...ALL].includes(p));
  return { ok, have, missing: ok ? [] : ['SELECT'] };
}
// Live: effective grants of the token's own principal on the catalog. Returns { ok, have, missing, principal, catalog } or { error }.
export async function walkerGrants(host, token, catalog, fetchFn = fetch) {
  const H = { Authorization: `Bearer ${token}` };
  const me = await (await fetchFn(`${host}/api/2.0/preview/scim/v2/Me`, { headers: H })).json();
  const principal = me.userName;
  if (!principal) return { error: 'cannot resolve the walker principal' };
  const r = await fetchFn(`${host}/api/2.1/unity-catalog/effective-permissions/catalog/${encodeURIComponent(catalog)}?principal=${encodeURIComponent(principal)}`, { headers: H });
  if (!r.ok) return { error: `effective-permissions ${r.status}`, principal, catalog };
  return { ...grantVerdict(await r.json()), principal, catalog };
}
