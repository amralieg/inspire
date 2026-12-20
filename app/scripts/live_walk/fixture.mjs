// Fixture steps a walk runs as the walk principal before it opens the App. No browser imports, so tests load it directly.
const TOKEN = process.env.WALK_TOKEN || '';
const scrub = (s) => (TOKEN ? String(s).split(TOKEN).join('***') : String(s));

// REQ-620 (walk620j): docs/save writes with the App's own token and needs CAN MANAGE on the run's business folder (the product's output
// write check asks for the same grant). A fresh scratch App walking an older run's folder lacks it, so the fixture gives it first and stops red
// with the workspace's answer when it cannot. Runs as the walk principal, which owns the fixture folder.
// REQ-620 (walk620k): the bulk bar says "Re-generate docs for N" once documents exist (REQ-562), so a walk
// of a run an earlier walk already saved must accept both labels.
export const DOCS_BUTTON = /^(Re-generate|Generate) docs for \d+/;
export const OVERALL_NAMES = [/deck.*\.pptx$/, /catalog.*\.pdf$/, /use_cases.*\.xlsx$/]; // saved names are <run>_deck_<n>_selected.pptx etc.
export const DOCS_WAIT_MS = 900000; // 61 files, one at a time, took over 300s
export async function grantAppFolder({ host = process.env.WALK_HOST, token = TOKEN, appSp, folder, fetchImpl = fetch }) {
  if (!appSp || !folder) throw new Error('grantAppFolder needs --app-sp <App service principal client id> and --grant-folder <workspace folder>');
  const call = async (path, opts = {}) => {
    const r = await fetchImpl(`${String(host).replace(/\/$/, '')}${path}`, { ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const body = await r.text(); let data = {}; try { data = JSON.parse(body); } catch { data = { message: body }; }
    if (!r.ok) throw new Error(`the App could not be given CAN MANAGE on ${folder}: ${opts.method || 'GET'} ${path.split('?')[0]} answered HTTP ${r.status}: ${scrub(String(data.message || data.error || '')).slice(0, 300)}`);
    return data;
  };
  const status = await call(`/api/2.0/workspace/get-status?path=${encodeURIComponent(folder)}`);
  const dir = `/api/2.0/permissions/directories/${encodeURIComponent(String(status.object_id))}`;
  const manages = (acl) => (acl.access_control_list || []).some((a) => a.service_principal_name === appSp && (a.all_permissions || []).some((p) => ['CAN_MANAGE', 'IS_OWNER'].includes(p.permission_level)));
  if (manages(await call(dir))) return { granted: false, folder };
  const after = await call(dir, { method: 'PATCH', body: JSON.stringify({ access_control_list: [{ service_principal_name: appSp, permission_level: 'CAN_MANAGE' }] }) });
  if (!manages(after)) throw new Error(`the App could not be given CAN MANAGE on ${folder}: the grant answered without it`);
  return { granted: true, folder };
}
