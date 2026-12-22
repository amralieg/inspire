// Fixture steps a walk runs as the walk principal before it opens the App. No browser imports, so tests load it directly.
import { currentToken } from './walkToken.mjs';
const TOKEN = process.env.WALK_TOKEN || '';
const scrub = (s) => (TOKEN ? String(s).split(TOKEN).join('***') : String(s));

// REQ-620 (walk620j): docs/save writes with the App's own token and needs CAN MANAGE on the run's business folder (the product's output
// write check asks for the same grant). A fresh scratch App walking an older run's folder lacks it, so the fixture gives it first and stops red
// with the workspace's answer when it cannot. Runs as the walk principal, which owns the fixture folder.
// REQ-620 (walk620k): the bulk bar says "Update Strategy Docs for N" once documents exist (REQ-562), so a walk
// of a run an earlier walk already saved must accept both labels.
export const DOCS_BUTTON = /^(Update )?Strategy Docs for \d+/;
export const OVERALL_NAMES = [/deck.*\.pptx$/, /catalog.*\.pdf$/, /use_cases.*\.xlsx$/]; // saved names are <run>_deck_<n>_selected.pptx etc.
export const DOCS_WAIT_MS = 900000; // 61 files, one at a time, took over 300s
export async function grantAppFolder({ host = process.env.WALK_HOST, token = currentToken(), appSp, folder, fetchImpl = fetch }) {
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

// REQ-800: a Discover launch saves the metadata snapshot into the run's output folder with the signed-in person's token, so the folder must belong to
// that person (the walk SP): the default output folder is the installer's, and the launch answered 502 "could not read the details of your tables as you"
// (run 300637917377341). The walk makes its own folder under its home, gives the App CAN MANAGE on it, and passes it as 11_generation_path.
export async function ownRunFolder({ host = process.env.WALK_HOST, token = currentToken(), appSp, stamp, fetchImpl = fetch }) {
  const base = String(host).replace(/\/$/, '');
  const call = async (path, opts = {}) => {
    const r = await fetchImpl(`${base}${path}`, { ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const text = await r.text(); let data = {}; try { data = JSON.parse(text); } catch { data = { message: text }; }
    if (!r.ok) throw new Error(`the walk could not make its own run folder: ${opts.method || 'GET'} ${path} answered HTTP ${r.status}: ${scrub(String(data.message || data.error || '')).slice(0, 300)}`);
    return data;
  };
  const me = await call('/api/2.0/preview/scim/v2/Me');
  const home = `/Users/${me.userName}`;
  const folder = `${home}/c98_lifecycle_${stamp}`;
  await call('/api/2.0/workspace/mkdirs', { method: 'POST', body: JSON.stringify({ path: folder }) });
  await grantAppFolder({ host, token, appSp, folder: `/Workspace${folder}`, fetchImpl });
  return `/Workspace${folder}`;
}

const HAS_BROWSE = (eff) => (eff.privilege_assignments || []).some((a) => (a.privileges || []).some((p) => ['BROWSE', 'ALL_PRIVILEGES'].includes(p.privilege)));
export async function walkCatalogBrowse({ host = process.env.WALK_HOST, token = currentToken(), catalog, fetchImpl = fetch }) {
  if (!catalog) throw new Error('walkCatalogBrowse needs the catalog the walk reads');
  const base = String(host).replace(/\/$/, '');
  const call = async (path, opts = {}) => {
    const r = await fetchImpl(`${base}${path}`, { ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    const text = await r.text(); let data = {}; try { data = JSON.parse(text); } catch { data = { message: text }; }
    if (!r.ok) throw new Error(`the walk principal has no BROWSE on catalog ${catalog} and could not get it: ${opts.method || 'GET'} ${path} answered HTTP ${r.status}: ${scrub(String(data.message || data.error || '')).slice(0, 200)}`);
    return data;
  };
  const me = await call('/api/2.0/preview/scim/v2/Me');
  const principal = me.userName || me.applicationId;
  const effective = `/api/2.1/unity-catalog/effective-permissions/catalog/${encodeURIComponent(catalog)}?principal=${encodeURIComponent(principal)}`;
  if (HAS_BROWSE(await call(effective))) return { granted: false, catalog, principal };
  await call(`/api/2.1/unity-catalog/permissions/catalog/${encodeURIComponent(catalog)}`, { method: 'PATCH', body: JSON.stringify({ changes: [{ principal, add: ['BROWSE'] }] }) });
  if (!HAS_BROWSE(await call(effective))) throw new Error(`the walk principal has no BROWSE on catalog ${catalog}: the grant answered without it`);
  return { granted: true, catalog, principal };
}

export function fixtureSchemaName(stamp) { return `walk_fixture_${String(stamp).replace(/[^a-z0-9_]/gi, '').toLowerCase()}`; }
export async function fixtureSchema({ host = process.env.WALK_HOST, token = currentToken(), catalog, stamp, fetchImpl = fetch }) {
  if (!catalog) throw new Error('fixtureSchema needs --fixture-catalog <an existing catalog>: the metastore is at its catalog limit, so the walk makes a schema, not a catalog');
  const name = fixtureSchemaName(stamp);
  const r = await fetchImpl(`${String(host).replace(/\/$/, '')}/api/2.1/unity-catalog/schemas`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name, catalog_name: catalog }) });
  const text = await r.text(); let data = {}; try { data = JSON.parse(text); } catch { data = { message: text }; }
  if (!r.ok && !/already exists/i.test(String(data.message || ''))) throw new Error(`the walk could not make fixture schema ${catalog}.${name}: HTTP ${r.status}: ${scrub(String(data.message || data.error || text).slice(0, 200))}`);
  return `${catalog}.${name}`;
}

export function scaleTableNames(schema, count) { return Array.from({ length: count }, (_v, i) => `${schema}.t${String(i).padStart(5, '0')}`); }
export async function fixtureTables({ host = process.env.WALK_HOST, token = currentToken(), warehouse, schema, count, fetchImpl = fetch, parallel = 16 }) {
  const names = scaleTableNames(schema, count);
  const url = `${String(host).replace(/\/$/, '')}/api/2.0/sql/statements`;
  let next = 0;
  const worker = async () => {
    while (next < names.length) {
      const name = names[next++];
      const r = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: warehouse, wait_timeout: '30s', statement: `CREATE TABLE IF NOT EXISTS ${name} AS SELECT 1 AS id` }) });
      if (!r.ok) throw new Error(`the walk could not make scale table ${name}: HTTP ${r.status}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, names.length) }, worker));
  return names;
}
