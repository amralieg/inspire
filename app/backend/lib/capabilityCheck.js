// REQ-596: what the App and the Inspire builder may create, read with GET probes only (never a create, grant or retry), for the kinds the
// person chose, so a wizard can refuse a kind after the choice. ok:null means "not proven read-only", never a green.
const { holdsLevel } = require('./inspireImplement');
const { capabilityText } = require('./apiRefusal');

const TTL_MS = 10 * 60 * 1000;
const USE = ['CAN_USE', 'CAN_MANAGE', 'IS_OWNER'];
const EDIT = ['CAN_EDIT', 'CAN_MANAGE', 'IS_OWNER'];
const KINDS_ON_WAREHOUSE = ['app', 'genie_space', 'dashboard', 'alert'];
const enc = encodeURIComponent;

const labelOf = (p) => String((p && (p.displayName || p.applicationId || p.userName)) || '').trim();
const jobCreateWho = (identity) => ({ identity, grant: 'permission to create jobs', resource: 'this workspace', step: 'the Workspace access entitlement and Allow unrestricted cluster creation (or serverless) for the App service principal' });

// A permissions ACL read: true or false when it answered, else null with the reason.
async function holds(get, path, who, levels, part) {
  const got = await get(path);
  if (!got.ok) return { ok: null, why: `${part} could not be read (HTTP ${got.status || 'no answer'})` };
  return { ok: holdsLevel(got.data, who.identities, who.groups, levels) };
}

async function probe({ get, builderId, warehouseId, folder, kinds }) {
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

  const implement = !builderId ? { ok: null, why: 'no builder service principal is set, so builds run as the App' }
    : !builderSp ? { ok: null, why: 'the builder service principal could not be read' }
      : {
        ...(await holds(get, `/api/2.0/permissions/servicePrincipals/${enc(builderSp.id)}`, appWho, USE, 'the builder service principal permissions')),
        grant: 'the Service principal: User role', resource: `service principal ${builder.label}`,
        step: `Permissions on the ${builder.label} service principal, role Service principal: User`,
      };

  const parts = [];
  if (kinds.length) {
    if (!warehouseId) parts.push({ ok: null, why: 'no SQL warehouse is picked' });
    else if (builder.unknown) parts.push({ ok: null, why: 'the builder service principal could not be read' });
    else {
      parts.push({ ...(await holds(get, `/api/2.0/permissions/sql/warehouses/${enc(warehouseId)}`, builder, USE, 'the SQL warehouse permissions')),
        grant: 'CAN_USE', resource: `SQL warehouse ${warehouseId}`, step: 'Can use under Permissions on the SQL warehouse' });
    }
  }
  if (kinds.length && folder) {
    const status = await get(`/api/2.0/workspace/get-status?path=${enc(folder)}`);
    parts.push(status.ok && status.data.object_id !== undefined
      ? { ...(await holds(get, `/api/2.0/permissions/directories/${enc(status.data.object_id)}`, builder, EDIT, 'the folder permissions')),
        grant: 'CAN_EDIT', resource: `folder ${folder}`, step: 'Can edit under Permissions on that folder' }
      : { ok: null, why: `the folder ${folder} could not be read (HTTP ${status.status || 'no answer'})` });
  }
  const resource = parts.find((p) => p.ok === false) || parts.find((p) => p.ok === null) || parts[0];

  return [
    { kind: 'implement_job', identity: appWho.label, resource: '', ...implement },
    ...kinds.map((kind) => ({ kind, identity: builder.label, ...resource })),
  ].map(({ why, ...c }) => ({ ...c, text: c.ok === false ? capabilityText(c) : '' }));
}

// The Discover job is created on Start by the App; its entitlement is read from the App's own SCIM record. Null when nothing proves it missing.
function discoverJobCheck(me) {
  const entitlements = ((me && me.entitlements) || []).map((e) => e && e.value);
  if (!entitlements.length || entitlements.includes('workspace-access')) return null;
  const who = jobCreateWho(labelOf(me) || 'The App');
  return { kind: 'discover_job', ok: false, ...who, text: capabilityText(who) };
}

// One cached answer per workspace host, builder, warehouse, folder and chosen kinds, for 10 minutes. `get(path)` is a GET with the App's token.
function createCapabilityCheck({ now = Date.now } = {}) {
  const cache = new Map();
  return async function capabilitiesOf({ host, get, builderId, warehouseId, folder, kinds = [] }) {
    const chosen = KINDS_ON_WAREHOUSE.filter((k) => kinds.includes(k));
    const key = [host, builderId, warehouseId, folder, chosen].join('|');
    const hit = cache.get(key);
    if (hit && now() - hit.at < TTL_MS) return hit.value;
    const value = await probe({ get, builderId, warehouseId, folder, kinds: chosen });
    cache.set(key, { at: now(), value });
    return value;
  };
}

module.exports = { createCapabilityCheck, discoverJobCheck, jobCreateWho, TTL_MS };
