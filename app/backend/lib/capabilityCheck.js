// REQ-596: what the App and the Inspire builder may create, read with GET probes only (never a create, grant or retry), for the kinds the
// person chose, so a wizard can refuse a kind after the choice. ok:null means "not proven read-only", never a green.
const { holdsLevel } = require('./inspireImplement');
const { capabilityText } = require('./apiRefusal');

const TTL_MS = 10 * 60 * 1000;
const USE = ['CAN_USE', 'CAN_MANAGE', 'IS_OWNER'];
const MANAGE = ['CAN_MANAGE', 'IS_OWNER'];
// REQ-597 B1: the Databricks Apps resources page says the user adding a resource needs Can manage on the resource and the app.
const APP_WAREHOUSE_TEXT = "go/inspire's build identity cannot attach the SQL warehouse to the App: an admin gives it Can manage on the warehouse, then Check again.";
const KINDS_ON_WAREHOUSE = ['app', 'genie_space', 'dashboard', 'alert'];
const enc = encodeURIComponent;

const labelOf = (p) => String((p && (p.displayName || p.applicationId || p.userName)) || '').trim();
const jobCreateWho = (identity) => ({ identity, grant: 'permission to create jobs', resource: 'this workspace', step: 'the Workspace access entitlement and Allow unrestricted cluster creation (or serverless) for the go/inspire App' });

// A permissions ACL read: true or false when it answered, else null with the reason.
async function holds(get, path, who, levels, part) {
  const got = await get(path);
  if (!got.ok) return { ok: null, why: `${part} could not be read (HTTP ${got.status || 'no answer'})` };
  return { ok: holdsLevel(got.data, who.identities, who.groups, levels) };
}

async function probe({ get, builderId, warehouseId, kinds }) {
  const me = await get('/api/2.0/preview/scim/v2/Me');
  const app = me.ok ? me.data : {};
  const appWho = { label: labelOf(app) || 'The App', identities: [app.applicationId, app.userName, app.displayName], groups: (app.groups || []).map((g) => g && (g.display || g.value)) };
  let builder = appWho;
  let builderSp = null;
  if (builderId) {
    const found = await get(`/api/2.0/preview/scim/v2/ServicePrincipals?filter=${enc(`applicationId eq "${builderId}"`)}`);
    builderSp = found.ok && found.data.Resources && found.data.Resources[0];
    builder = builderSp
      ? { label: labelOf(builderSp), identities: [builderId, builderSp.displayName], groups: (builderSp.groups || []).map((g) => g && (g.display || g.value)) }
      : { label: builderId, unknown: true, identities: [builderId], groups: [] };
  }

  const implement = !builderId ? { ok: null, why: 'no builder is set, so builds run as the App' }
    : !builderSp ? { ok: null, why: 'the builder could not be read' }
      : {
        ...(await holds(get, `/api/2.0/permissions/servicePrincipals/${enc(builderSp.id)}`, appWho, USE, 'the builder permissions')),
        grant: 'the Service principal: User role', resource: `the builder ${builder.label}`,
        step: `Permissions on ${builder.label}, role Service principal: User`,
      };

  const parts = [];
  if (kinds.length) {
    if (!warehouseId) parts.push({ ok: null, why: 'no SQL warehouse is picked' });
    else if (builder.unknown) parts.push({ ok: null, why: 'the builder could not be read' });
    else {
      parts.push({ ...(await holds(get, `/api/2.0/permissions/sql/warehouses/${enc(warehouseId)}`, builder, USE, 'the SQL warehouse permissions')),
        grant: 'CAN_USE', resource: `SQL warehouse ${warehouseId}`, step: 'Can use under Permissions on the SQL warehouse' });
    }
  }
  const resource = parts.find((p) => p.ok === false) || parts.find((p) => p.ok === null) || parts[0];
  const manage = kinds.includes('app') && warehouseId && !builder.unknown && resource.ok === true
    ? await holds(get, `/api/2.0/permissions/sql/warehouses/${enc(warehouseId)}`, builder, MANAGE, 'the SQL warehouse permissions') : null;
  const appResource = manage && manage.ok === false
    ? { ...manage, grant: 'CAN_MANAGE', resource: `SQL warehouse ${warehouseId}`, step: 'Can manage under Permissions on the SQL warehouse', text: APP_WAREHOUSE_TEXT } : resource;

  return [
    { kind: 'implement_job', identity: appWho.label, resource: '', ...implement },
    ...kinds.map((kind) => ({ kind, identity: builder.label, ...(kind === 'app' ? appResource : resource) })),
  ].map(({ why, ...c }) => ({ ...c, text: c.ok === false ? c.text || capabilityText(c) : '' }));
}

// One cached answer per workspace host, builder, warehouse and chosen kinds, for 10 minutes. `get(path)` is a GET with the App's token.
function createCapabilityCheck({ now = Date.now } = {}) {
  const cache = new Map();
  return async function capabilitiesOf({ host, get, builderId, warehouseId, kinds = [] }) {
    const chosen = KINDS_ON_WAREHOUSE.filter((k) => kinds.includes(k));
    const key = [host, builderId, warehouseId, chosen].join('|');
    const hit = cache.get(key);
    if (hit && now() - hit.at < TTL_MS) return hit.value;
    const value = await probe({ get, builderId, warehouseId, kinds: chosen });
    cache.set(key, { at: now(), value });
    return value;
  };
}

// REQ-597: the run scope, probed when Start run is pressed. GET probes only; a probe that cannot be read is ok:null and never blocks.
const answer = (ok, text) => ({ ok, text: ok === false ? text : '' });
async function runProbe({ get, getPerson, warehouseId, database }) {
  const [catalog, schema] = String(database || '').split('.');
  const [jobs, person, app] = await Promise.all([get('/api/2.1/jobs/list?limit=1'), getPerson('/api/2.0/preview/scim/v2/Me'), get('/api/2.0/preview/scim/v2/Me')]);
  const acl = warehouseId && person.ok ? await get(`/api/2.0/permissions/sql/warehouses/${enc(warehouseId)}`) : { ok: false };
  const sp = app.ok && app.data.applicationId;
  const grants = catalog && schema && sp ? await get(`/api/2.1/unity-catalog/effective-permissions/schema/${enc(`${catalog}.${schema}`)}?principal=${enc(sp)}`) : { ok: false };
  const holds = (r, names) => (r.data.privilege_assignments || []).some((a) => a.principal === sp && (a.privileges || []).some((x) => names.includes(x.privilege)));
  // IPG-058: a schema grant under a catalog the App cannot open fails at MVP start; read the catalog too. Unreadable is no opinion.
  const cat = catalog && sp ? await get(`/api/2.1/unity-catalog/effective-permissions/catalog/${enc(catalog)}?principal=${enc(sp)}`) : { ok: false };
  const catalogClosed = cat.ok && (cat.data.privilege_assignments || []).length > 0 && !holds(cat, ['USE_CATALOG', 'ALL_PRIVILEGES']);
  const held = grants.ok && holds(grants, ['CREATE_TABLE', 'ALL_PRIVILEGES']) && !catalogClosed;
  return [
    { kind: 'create_job', ...answer(jobs.ok ? true : jobs.status === 403 ? false : null, "The go/inspire App cannot create jobs: an admin turns on Workspace access for it, then Check again.") },
    { kind: 'warehouse_use', ...answer(acl.ok && (acl.data.access_control_list || []).length ? holdsLevel(acl.data, [person.data.userName], (person.data.groups || []).map((g) => g && g.display), USE) : null, 'You cannot use the SQL warehouse go/inspire runs on: ask its manager for Can use.') },
    { kind: 'output_schema', ...answer(grants.ok && (grants.data.privilege_assignments || []).length ? held : null, catalogClosed ? `The SP cannot use the catalog ${catalog}: its owner runs GRANT USE CATALOG.` : `The SP cannot write to ${catalog}.${schema}: its owner runs the GRANT.`) },
  ];
}

module.exports = { createCapabilityCheck, runProbe, jobCreateWho, TTL_MS };
