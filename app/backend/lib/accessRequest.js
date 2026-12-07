// Request for Access (Unity Catalog, REST /api/3.0/rfa): a request asks the owner of a securable for the privileges a GRANT in the
// Permission Required dialog names. REQ-645 (supersedes SEC-02 person-token sending): it goes out with the App token, because the person's token
// never holds the 'unity-catalog' scope. Every grant, the person's own included, names its principal as behalf_of (its SCIM id), so the
// owner sees who the access is for. A principal that cannot be resolved stays copy-only. The API needs the user-app scope
// 'unity-catalog' (Databricks API reference, Request For Access: "API scopes: unity-catalog"), which the Apps API does not grant as a
// user scope (the workspace refused it on install, REQ-320). A refused send falls back to the copyable SQL under Advanced, opened (REQ-313).
const { plainScope } = require('./apiRefusal');
const RFA_SCOPE = 'unity-catalog';
const RFA_TYPES = new Set(['CATALOG', 'SCHEMA', 'TABLE', 'VOLUME']);
const GRANT_RE = /^GRANT\s+(.+?)\s+ON\s+(CATALOG|SCHEMA|TABLE|VOLUME)\s+(.+?)\s+TO\s+(.+?);?$/i;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCIM = '/api/2.0/preview/scim/v2';
const COMMENT = 'Requested through Inspire for a use case I run';
const NO_DESTINATION = 'no one has set up where access requests for these go yet, so ask your Databricks admin to send them the copied text';
const NO_PERSON = 'go/inspire cannot tell who is signed in, so it cannot send the request as you';
const NO_GRANT = 'none of these grants can be requested through Request for Access';
const NO_PRINCIPAL = 'go/inspire could not find a principal one of these grants names, so that grant can only be copied';

const cleanName = (text) => String(text || '').replace(/`/g, '').trim();

// One GRANT statement as its grantee, securable and privilege. Only the securable types Request for Access takes are read.
function parseGrant(statement) {
  const hit = GRANT_RE.exec(String(statement || '').trim());
  if (!hit) return null;
  const type = hit[2].toUpperCase();
  if (!RFA_TYPES.has(type)) return null;
  const grantee = cleanName(hit[4]);
  const fullName = cleanName(hit[3]);
  if (!grantee || !fullName) return null;
  return { grantee, type, fullName, privilege: hit[1].trim().toUpperCase().replace(/\s+/g, '_') };
}

// The requestable grants of a dialog: one entry per grantee and securable, with its privileges once each.
// SEC-01 (W3): the request asks for the same table-level securables as the SQL the dialog shows; grants are never widened.
function requestsOf(statements) {
  const byKey = new Map();
  for (const statement of Array.isArray(statements) ? statements : []) {
    const grant = parseGrant(statement);
    if (!grant) continue;
    const key = `${grant.grantee.toLowerCase()}|${grant.type}:${grant.fullName}`;
    if (!byKey.has(key)) byKey.set(key, { grantee: grant.grantee, securable: { type: grant.type, full_name: grant.fullName }, permissions: [] });
    const entry = byKey.get(key);
    if (!entry.permissions.includes(grant.privilege)) entry.permissions.push(grant.privilege);
  }
  return [...byKey.values()];
}

const destinationsPath = (securable) => `/api/3.0/rfa/destinations/${securable.type.toLowerCase()}/${encodeURIComponent(securable.full_name)}`;

// A destination is its address (an email, a URL, a notification destination id), or the owner of the securable for a special one.
function destinationLabel(destination, securable) {
  const id = String(destination?.destination_id || '').trim();
  if (id) return id;
  return `the owner of ${securable.type.toLowerCase()} ${securable.full_name}`;
}

function failureText(got) {
  const data = got?.data && typeof got.data === 'object' ? got.data : {};
  return plainScope(String(data.message || data.error || data.raw || `the workspace answered ${got ? got.status : 0}`));
}

// The SCIM record of a grantee: a service principal named by its application id, else a user by name, else a group by name.
// A name SCIM does not know returns null, so that grant stays copy-only.
async function resolvePrincipal(call, grantee, cache) {
  const key = grantee.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  if (/["\\]/.test(grantee)) {
    cache.set(key, null);
    return null;
  }
  const lookups = [
    ...(UUID_RE.test(grantee) ? [[`ServicePrincipals`, `applicationId eq "${grantee}"`, 'SERVICE_PRINCIPAL']] : []),
    ['Users', `userName eq "${grantee}"`, 'USER_PRINCIPAL'],
    ['Groups', `displayName eq "${grantee}"`, 'GROUP_PRINCIPAL'],
  ];
  let found = null;
  for (const [resource, filter, principalType] of lookups) {
    const got = await call(`${SCIM}/${resource}?filter=${encodeURIComponent(filter)}`, { method: 'GET' });
    const id = got?.ok && Array.isArray(got.data?.Resources) && got.data.Resources[0] ? String(got.data.Resources[0].id || '') : '';
    if (id) {
      found = { id, principal_type: principalType };
      break;
    }
  }
  cache.set(key, found);
  return found;
}

// REQ-645: the signed-in person's SCIM record, read with the App's call; null when SCIM does not know them (their grants are then copy-only, never sent as the App).
const resolvePerson = (call, who) => (who ? resolvePrincipal(call, who, new Map()) : null);

// REQ-315: a table with no destination of its own inherits its schema's, then its catalog's. The first level that names one wins.
function parentsOf(securable) {
  const parts = String(securable.full_name || '').split('.');
  const parents = [];
  if ((securable.type === 'TABLE' || securable.type === 'VOLUME') && parts.length >= 2) parents.push({ type: 'SCHEMA', full_name: parts.slice(0, 2).join('.') });
  if (securable.type !== 'CATALOG' && parts.length >= 1) parents.push({ type: 'CATALOG', full_name: parts[0] });
  return parents;
}

async function destinationsOfChain(call, securable) {
  let reason = '';
  for (const level of [securable, ...parentsOf(securable)]) {
    const got = await call(destinationsPath(level), { method: 'GET' });
    // c36: a level the App cannot read (404/403) names no destination, but its schema and catalog may; the walk goes on.
    reason = got.ok ? '' : failureText(got);
    if (!got.ok) continue;
    const found = Array.isArray(got.data?.destinations) ? got.data.destinations : [];
    if (found.length) return { labels: found.map((d) => destinationLabel(d, level)), reason: '' };
  }
  return { labels: [], reason };
}

// Reads the destinations of each requestable securable once (with its parents), resolves each grantee, and keeps the requests that can be sent.
async function checkAccessRequest({ call, personCall = call, who, statements, host, scope, person }) {
  const got = await checkOffer({ call, who, statements, person });
  return { ...got, links: await personLinks(personCall, linksOf(statements, host, scope)) };
}

async function checkOffer({ call, who, statements, person }) {
  if (!who) return { offered: false, destinations: [], reason: NO_PERSON, pending: [] };
  const requests = requestsOf(statements);
  if (!requests.length) return { offered: false, destinations: [], reason: NO_GRANT, pending: [] };
  const destinationsOfSecurable = new Map();
  let reason = '';
  for (const request of requests) {
    const key = `${request.securable.type}:${request.securable.full_name}`;
    if (destinationsOfSecurable.has(key)) continue;
    const found = await destinationsOfChain(call, request.securable);
    if (found.reason) reason = found.reason;
    destinationsOfSecurable.set(key, found.labels);
  }
  const cache = new Map();
  const pending = [];
  const labels = [];
  let unresolved = false;
  for (const request of requests) {
    const destinations = destinationsOfSecurable.get(`${request.securable.type}:${request.securable.full_name}`) || [];
    if (!destinations.length) continue;
    const isPerson = request.grantee.toLowerCase() === String(who).toLowerCase();
    const principal = isPerson ? person : await resolvePrincipal(call, request.grantee, cache);
    if (principal === null) {
      unresolved = true;
      continue;
    }
    pending.push({ ...request, principal, destinations });
    labels.push(...destinations);
  }
  const destinations = [...new Set(labels)];
  if (pending.length) return { offered: true, destinations, reason: '', pending };
  if (unresolved) return { offered: false, destinations: [], reason: NO_PRINCIPAL, pending: [] };
  return { offered: false, destinations: [], reason: reason || NO_DESTINATION, pending: [] };
}

// One request object per principal (the API needs each principal once per call). Every grant names its principal (REQ-645).
function requestBodyOf(pending) {
  const byPrincipal = new Map();
  for (const request of pending) {
    const key = request.principal ? request.principal.id : 'requester';
    if (!byPrincipal.has(key)) {
      byPrincipal.set(key, {
        ...(request.principal ? { behalf_of: { id: request.principal.id, principal_type: request.principal.principal_type } } : {}),
        comment: COMMENT,
        securable_permissions: [],
      });
    }
    byPrincipal.get(key).securable_permissions.push({ securable: request.securable, permissions: request.permissions });
  }
  return { requests: [...byPrincipal.values()] };
}

// REQ-408b: one Request for Access call per owner (the destinations), listing every securable that owner decides, so an admin gets one message, never one per table.
async function postGrouped(call, pending) {
  const groups = new Map();
  for (const request of pending) {
    const key = [...request.destinations].sort().join(',');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(request);
  }
  const answers = new Map();
  for (const group of groups.values()) {
    const got = await call('/api/3.0/rfa/requests', { method: 'POST', body: JSON.stringify(requestBodyOf(group)) });
    for (const request of group) answers.set(request, got);
  }
  return answers;
}

// REQ-408b (owner decision): when the run needs most tables of a schema, ask at the schema; otherwise keep the table level (SEC-01).
// The one rule: more than half of the schema's tables.
const wantsSchema = (needed, total) => total > 0 && needed * 2 > total;
async function tablesInSchema(call, schema) {
  const [catalog, name] = schema.split('.');
  let total = 0;
  let token = '';
  for (let page = 0; page < 20; page += 1) {
    const got = await call(`/api/2.1/unity-catalog/tables?catalog_name=${encodeURIComponent(catalog)}&schema_name=${encodeURIComponent(name)}&include_browse=true&max_results=1000${token ? `&page_token=${encodeURIComponent(token)}` : ''}`, { method: 'GET' });
    if (!got || !got.ok || !Array.isArray(got.data?.tables)) return 0;
    total += got.data.tables.length;
    token = String(got.data.next_page_token || '');
    if (!token) return total;
  }
  return 0;
}
async function widenToSchemas(call, objects) {
  const bySchema = new Map();
  for (const o of objects) if (o.type === 'TABLE') {
    const schema = o.full_name.split('.').slice(0, 2).join('.');
    bySchema.set(schema, [...(bySchema.get(schema) || []), o]);
  }
  const widened = new Map();
  for (const [schema, tables] of bySchema) {
    const needed = new Set(tables.map((t) => t.full_name.toLowerCase())).size;
    if (needed > 1 && wantsSchema(needed, await tablesInSchema(call, schema))) widened.set(schema, ROLES.filter((r) => tables.some((t) => t.need.includes(r))));
  }
  const out = [];
  const seen = new Set();
  for (const o of objects) {
    const schema = o.full_name.split('.').slice(0, 2).join('.');
    if (o.type !== 'TABLE' || !widened.has(schema)) { out.push(o); continue; }
    if (seen.has(schema)) continue;
    seen.add(schema);
    out.push({ type: 'SCHEMA', full_name: schema, need: widened.get(schema) });
  }
  return out;
}

// REQ-410 (Request access fallback): the Catalog Explorer page of each requestable securable. Databricks documents this page as the direct
// URL an object's request is made from (docs: manage-privileges/access-requests); it has no documented deep link that opens the dialog.
// A host that is not set gives no links, so the dialog shows only the copy text.
const EXPLORE_PATH = {
  CATALOG: (p) => `/explore/data/${p[0]}`,
  SCHEMA: (p) => `/explore/data/${p[0]}/${p[1]}`,
  TABLE: (p) => `/explore/data/${p[0]}/${p[1]}/${p[2]}`,
  // A volume's own Catalog Explorer path is not in the docs, so a volume links to its schema page (the one documented pattern).
  VOLUME: (p) => `/explore/data/${p[0]}/${p[1]}`,
};

function explorerUrl(host, securable) {
  const trimmed = String(host || '').trim().replace(/\/+$/, '');
  const build = EXPLORE_PATH[securable.type];
  if (!trimmed || !build) return '';
  const base = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parts = securable.full_name.split('.').map((p) => encodeURIComponent(p));
  return `${base}${build(parts)}?activeTab=permissions`;
}

// c23: a securable is in the run's scope when the scope names it, its schema, or its catalog. No scope given: everything is in.
function inScope(fullName, scope) {
  if (!Array.isArray(scope)) return true;
  return scope.some((s) => fullName === s || fullName.startsWith(`${s}.`));
}

// c23: a link names a catalog only the person's own token can list. The listing failing leaves the links as the statements gave them
// (the statements came from the person's own dialog); a listing that answers drops every catalog it does not hold.
async function personLinks(call, links) {
  if (!links.length) return links;
  let listed;
  try {
    const got = await call('/api/2.1/unity-catalog/catalogs?max_results=1000');
    listed = got && got.ok && Array.isArray(got.data?.catalogs) ? new Set(got.data.catalogs.map((c) => c.name)) : null;
  } catch {
    listed = null;
  }
  return listed ? links.filter((l) => listed.has(l.full_name.split('.')[0])) : links;
}

function linksOf(statements, host, scope) {
  const seen = new Set();
  const links = [];
  for (const request of requestsOf(statements)) {
    if (!inScope(request.securable.full_name, scope)) continue;
    const url = explorerUrl(host, request.securable);
    const key = `${request.securable.type}:${request.securable.full_name}`;
    if (!url || seen.has(key)) continue;
    seen.add(key);
    links.push({ type: request.securable.type, full_name: request.securable.full_name, url });
  }
  return links;
}

// Sends the requests the check kept. Destinations are read first, so no request is sent where none is set.
async function sendAccessRequest({ call, personCall = call, who, statements, host, scope, person }) {
  const check = await checkOffer({ call, who, statements, person });
  const links = () => personLinks(personCall, linksOf(statements, host, scope));
  if (!check.offered) return { sent: false, destinations: [], reason: check.reason, links: await links() };
  const got = [...(await postGrouped(call, check.pending)).values()].find((g) => !g.ok) || { ok: true };
  if (!got.ok) return { sent: false, destinations: [], reason: failureText(got), links: await links() };
  return { sent: true, destinations: check.destinations, reason: '', links: await links() };
}

// REQ-521: Request Access for picked objects. Read access only; one GRANT per privilege so requestsOf merges them unchanged.
const OBJECT_PARTS = { CATALOG: 1, SCHEMA: 2, TABLE: 3 };
const OBJECT_PRIVILEGES = { CATALOG: ['USE CATALOG', 'USE SCHEMA', 'SELECT'], SCHEMA: ['USE SCHEMA', 'SELECT'], TABLE: ['SELECT'] };
const MAX_OBJECTS = 50;
const TOO_MANY = `Pick at most ${MAX_OBJECTS} objects per request.`;
const BAD_OBJECT = 'Each object needs a type of CATALOG, SCHEMA or TABLE and its full name.';

const BAD_NEED = 'Each object can ask access only for you, for go/inspire, or for both.';
const NO_APP_PRINCIPAL = 'go/inspire could not find its own account in this workspace, so ask the data owner to run the grant below';
const NO_APP_ACCOUNT = 'go/inspire has no account of its own here, so only your access can be asked for';
const ROLES = ['person', 'inspire'];

// REQ-522: `need` is role words only (never a principal name). Absent means the person, so a REQ-521 body is unchanged.
function needOf(raw) {
  if (raw === undefined) return ['person'];
  if (!Array.isArray(raw) || !raw.length || raw.some((r) => !ROLES.includes(r))) return null;
  return ROLES.filter((r) => raw.includes(r));
}

// Returns { error } for a refused body, else { objects: [{ type, full_name, need }] } with nothing else carried over from the body.
function checkObjects(objects) {
  if (!Array.isArray(objects) || !objects.length) return { error: BAD_OBJECT };
  if (objects.length > MAX_OBJECTS) return { error: TOO_MANY };
  const clean = [];
  for (const o of objects) {
    const type = String(o && o.type || '').toUpperCase();
    const fullName = String(o && o.full_name || '').trim();
    const parts = fullName.split('.');
    if (!OBJECT_PARTS[type] || parts.length !== OBJECT_PARTS[type] || parts.some((p) => !p.trim())) return { error: BAD_OBJECT };
    const need = needOf(o.need);
    if (!need) return { error: BAD_NEED };
    clean.push({ type, full_name: fullName, need });
  }
  return { objects: clean };
}

const quoteName = (name) => name.split('.').map((p) => `\`${p.replace(/`/g, '')}\``).join('.');

function objectStatements(objects, who) {
  const out = [];
  for (const o of objects) {
    for (const privilege of OBJECT_PRIVILEGES[o.type]) out.push(`GRANT ${privilege} ON ${o.type} ${quoteName(o.full_name)} TO \`${String(who).replace(/`/g, '')}\``);
  }
  return out;
}

// c36 (REQ-795): Try again only re-checks, with the person's own token; a browse-only or refused answer is not read access. Nothing is sent.
const UC_PATH = { CATALOG: 'catalogs', SCHEMA: 'schemas', TABLE: 'tables' };
const readableNow = async (call, objects) => ({ results: await Promise.all(objects.map(async ({ type, full_name }) => {
  const got = await call(`/api/2.1/unity-catalog/${UC_PATH[type]}/${encodeURIComponent(full_name)}?include_browse=true`, { method: 'GET' });
  return { type, full_name, readable: Boolean(got.ok && got.data?.browse_only !== true) };
})) });

// One batched request for the picked objects: the person as requester and, where asked, the App through behalf_of. Answers per object per
// principal (person before inspire); the existing RfA path does the work. Grantees are built here only: `who` and `app`.
async function sendObjectRequest({ call, who, objects: picked, app = '', person, host = '' }) {
  const objects = who ? await widenToSchemas(call, picked) : picked;
  const row = (o, role, sent, reason, destinations = [], extra = {}) => ({ type: o.type, full_name: o.full_name, for: role, sent, destinations, reason, url: explorerUrl(host, o), ...extra });
  const wanted = objects.flatMap((o) => (o.need || ['person']).map((role) => ({ o, role })));
  const summary = (rows) => {
    const sentRows = rows.filter((r) => r.sent);
    const failed = rows.find((r) => !r.sent);
    return { sent: sentRows.length > 0, destinations: [...new Set(sentRows.flatMap((r) => r.destinations))], reason: sentRows.length ? '' : (failed ? failed.reason : ''), links: [], results: rows };
  };
  if (!who) return summary(wanted.map(({ o, role }) => row(o, role, false, NO_PERSON)));
  const granteeOf = { person: who, inspire: app };
  const destinationsOf = new Map();
  for (const o of objects) destinationsOf.set(`${o.type}:${o.full_name}`, await destinationsOfChain(call, o));
  const live = wanted.filter(({ o, role }) => granteeOf[role] && destinationsOf.get(`${o.type}:${o.full_name}`).labels.length);
  const statementsOf = (o, role) => objectStatements([o], granteeOf[role]);
  let check = { pending: [] };
  if (live.length) check = await checkOffer({ call, who, person, statements: live.flatMap(({ o, role }) => statementsOf(o, role)) });
  const answers = check.pending.length ? await postGrouped(call, check.pending) : new Map();
  const pendingOf = (o, role) => check.pending.find((p) => p.securable.type === o.type && p.securable.full_name === o.full_name
    && (p.grantee.toLowerCase() === String(granteeOf[role]).toLowerCase()));
  const rows = wanted.map(({ o, role }) => {
    const found = destinationsOf.get(`${o.type}:${o.full_name}`);
    if (!granteeOf[role]) return row(o, role, false, NO_APP_ACCOUNT);
    if (!found.labels.length) return row(o, role, false, found.reason || NO_DESTINATION);
    const mine = pendingOf(o, role);
    if (!mine) return row(o, role, false, NO_APP_PRINCIPAL, [], { statements: statementsOf(o, role) });
    const posted = answers.get(mine);
    return posted.ok ? row(o, role, true, '', found.labels) : row(o, role, false, failureText(posted), [], { statements: statementsOf(o, role) });
  });
  // A table covered by a schema request answers with that request, under the table's own name.
  const answered = picked.flatMap((o) => (o.need || ['person']).map((role) => {
    const base = rows.find((r) => r.for === role && ((r.type === o.type && r.full_name === o.full_name) || (r.type === 'SCHEMA' && o.type === 'TABLE' && r.full_name === o.full_name.split('.').slice(0, 2).join('.'))));
    return { ...base, type: o.type, full_name: o.full_name };
  }));
  return summary(answered);
}

// The one builder service principal by application id, with the groups it belongs to.
async function builderIdentity(call, builder) {
  const found = await call(`${SCIM}/ServicePrincipals?filter=${encodeURIComponent(`applicationId eq "${builder}"`)}`);
  const groups = ((found.data?.Resources || [])[0]?.groups || []).map((g) => String(g.display || g.value || '').trim()).filter(Boolean);
  return { id: builder, groups };
}

module.exports = {
  builderIdentity,
  MAX_OBJECTS, checkObjects, objectStatements, sendObjectRequest, readableNow,
  RFA_SCOPE, COMMENT, NO_DESTINATION, NO_PRINCIPAL, requestsOf, parseGrant, destinationsPath, destinationLabel, requestBodyOf, resolvePerson,
  checkAccessRequest, sendAccessRequest, explorerUrl, linksOf, inScope,
};
