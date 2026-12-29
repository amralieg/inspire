// REQ-1163: after an MVP build, every Table Scope view of the use case reads only the selected columns and rows. Needs a live workspace; not run in CI.
// Usage: WALK_HOST=<workspace url> WALK_TOKEN=<token> node walk_req1163_mvpScope.mjs --schema <catalog.schema holding the scope views> [--tag <use case tag>] [--columns a,b] [--rows "brand = 'alpha'"]
// Exits 1 when no scope view is found, when one selects *, reads a column outside --columns, or lacks a --rows fragment in its WHERE.
import { args, currentToken } from './walklib.mjs';
import { scopeViewProblems } from './mvpScopeCheck.mjs';

const HOST = () => (process.env.WALK_HOST || '').replace(/\/$/, '');
const defaultApi = async (path) => {
  const r = await fetch(HOST() + path, { headers: { Authorization: `Bearer ${currentToken()}` } });
  return { status: r.status, j: await r.json().catch(() => ({})) };
};

export async function scopeWalk(a, api = defaultApi) {
  const [catalog, schema] = String(a.schema || '').replace(/`/g, '').split('.');
  if (!catalog || !schema) return ['--schema must be catalog.schema'];
  const list = await api(`/api/2.1/unity-catalog/tables?catalog_name=${encodeURIComponent(catalog)}&schema_name=${encodeURIComponent(schema)}&max_results=500`);
  const views = (list.j.tables || []).filter((t) => /__implement_scope(__candidate)?(__v[0-9]+)?$/.test(t.name) && (!a.tag || t.name.includes(`__${a.tag}__`)));
  if (!views.length) return [`no Table Scope view found in ${a.schema}${a.tag ? ` for tag ${a.tag}` : ''}`];
  const want = { columns: a.columns ? String(a.columns).split(',').map((c) => c.trim()) : [], rows: a.rows ? [String(a.rows)] : [] };
  const problems = [];
  for (const view of views) {
    const one = await api(`/api/2.1/unity-catalog/tables/${encodeURIComponent(view.full_name || `${catalog}.${schema}.${view.name}`)}`);
    problems.push(...scopeViewProblems(view.name, one.j.view_definition, want));
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = await scopeWalk(args());
  for (const p of problems) console.log('FAIL', p);
  console.log(problems.length ? 'REQ-1163 FAIL' : 'REQ-1163 PASS');
  process.exit(problems.length ? 1 : 0);
}
