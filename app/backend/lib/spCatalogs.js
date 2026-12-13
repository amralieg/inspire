// REQ-420 (D-SL-13): the catalogs Inspire offers come from what the App's own service principal can read right now (its live grants),
// never from the installer's pick (INSPIRE_DATA_CATALOGS only seeds the grants). A catalog the principal can see but cannot fully read
// (for example USE CATALOG without SELECT) is listed with the exact GRANT lines it is missing, for the Permission Required dialog.
const { listCatalogs } = require('./ucReads');
const { mapLimit } = require('./mapLimit');
const { parseExactJson } = require('./exactJson');
const { permissionRequired, readStatements } = require('./permissions');

const UC = '/api/2.1/unity-catalog';
// What a catalog needs for the App to read its data. Each line below is asked at catalog level; the held privileges come from
// Unity Catalog's effective permissions of the principal, so a grant made higher up or by a group counts.
const CATALOG_READ = [['USE CATALOG', 'catalog'], ['SELECT', 'catalog'], ['READ METADATA', 'catalog']];

const key = (name) => String(name || '').replace(/`/g, '').trim().toLowerCase();

// The privileges held on one securable (type 'catalog', 'schema' or 'table'; `catalog` is its full name), or null when Unity Catalog will not say
// (then the catalog is listed without a verdict).
async function heldOn(dbFetch, host, token, catalog, principal, type = 'catalog') {
  try {
    const resp = await dbFetch(host, token, `${UC}/effective-permissions/${type}/${encodeURIComponent(catalog)}?principal=${encodeURIComponent(principal)}`);
    if (!resp.ok) return null;
    const data = parseExactJson((await resp.text()) || '{}');
    const held = new Set();
    for (const entry of Array.isArray(data.privilege_assignments) ? data.privilege_assignments : []) {
      for (const item of Array.isArray(entry.privileges) ? entry.privileges : []) held.add(String(item.privilege || item).toUpperCase().replace(/\s+/g, '_'));
    }
    return held;
  } catch {
    return null;
  }
}

// REQ-522: whether a principal that holds `held` can read (null when Unity Catalog would not say). ALL_PRIVILEGES covers every privilege.
const readsEverything = (held, needed) => (held ? (held.has('ALL_PRIVILEGES') || needed.every((p) => held.has(p))) : null);

// Returns { names: Map(lowercase -> { name, missing: [GRANT lines] }) } for every catalog the principal sees, or null when the principal's
// catalogs cannot be listed (the caller then keeps the person's own list). `listed` is a listing the caller already read with this same
// token ({ items, truncated }); it is used as is, so the catalogs are not listed twice. `only` (a list of names) reads just those catalogs.
async function spGrantedCatalogs(dbFetch, host, token, principal, listed = null, until = 0, only = null, ahead = null) {
  if (!token || !principal) return null;
  // REQ-803 R3: with `only` and no listing yet, the named catalogs' permissions are read while the catalogs are listed, not after.
  const early = only && !listed ? new Map([...new Set(only.map(key))].map((n) => [n, heldOn(dbFetch, host, token, n, principal)])) : null;
  if (!listed) {
    try {
      listed = await listCatalogs(dbFetch, host, token);
    } catch {
      return null;
    }
  }
  const names = new Map();
  await mapLimit((listed.items || []).filter((c) => c && c.name && !String(c.name).startsWith('__') && (!only || only.map(key).includes(key(c.name)))), 16, async (c) => {
    if (until && Date.now() > until) return; // the caller has stopped waiting: no more probes
    const held = await (ahead && ahead.held.get(key(c.name)) || early && early.get(key(c.name)) || heldOn(dbFetch, host, token, c.name, principal));
    const lacking = held ? CATALOG_READ.filter(([privilege]) => !held.has('ALL_PRIVILEGES') || privilege === 'READ METADATA')
      .filter(([privilege]) => !held.has(privilege.replace(/ /g, '_'))) : [];
    const missing = readStatements(c.name, principal, lacking);
    const reads = readsEverything(held, ['USE_CATALOG', 'USE_SCHEMA', 'SELECT']);
    names.set(key(c.name), { name: c.name, missing, inspireReadable: reads === false && held.has('USE_CATALOG') ? null : reads, schemasDecide: reads === false && held.has('USE_CATALOG') }); // RC3-W2b-04: USE CATALOG only (the install catalog is granted per schema): the schema rows decide
  });
  return { names, truncated: Boolean(listed.truncated) };
}

// REQ-471: the lowercase names of the catalogs `principal`'s own token lists without BROWSE (null when that list fails or is cut). Unity Catalog
// throttles effective-permissions reads (429), and a principal holds no privilege on a catalog it cannot list, so only the listed ones are read.
function visibleCatalogNames(dbFetch, host, token) {
  return listCatalogs(dbFetch, host, token).then((l) => (l.truncated ? null : new Set(l.items.map((c) => key(c.name))))).catch(() => null);
}
const heldOfVisible = (dbFetch, host, token, name, principal, visible) => (visible
  ? visible.then((names) => (names && !names.has(key(name)) ? new Set() : heldOn(dbFetch, host, token, name, principal)))
  : heldOn(dbFetch, host, token, name, principal));

// REQ-471: a metastore of hundreds of catalogs is listed a page (about 60) at a time, one page after the other, and the grant reads used to start only
// after the last page. `ahead.onPage` starts each page's grant reads (at most `limit` in flight) while the next page is read; spGrantedCatalogs then finds them done.
function readAhead(dbFetch, host, token, principal, limit = 16, visible = null) {
  const held = new Map();
  const queue = [];
  let active = 0;
  const pump = () => {
    while (active < limit && queue.length) {
      const [name, settle] = queue.shift();
      active += 1;
      heldOfVisible(dbFetch, host, token, name, principal, visible).then(settle).finally(() => { active -= 1; pump(); });
    }
  };
  const onPage = (items) => {
    if (!token || !principal) return;
    for (const c of items || []) {
      if (!c || !c.name || String(c.name).startsWith('__') || held.has(key(c.name))) continue;
      held.set(key(c.name), new Promise((settle) => queue.push([c.name, settle])));
    }
    pump();
  };
  return { held, onPage };
}

// The picker's catalogs: the ones the person sees and the principal can read, partial ones flagged with their missing GRANT lines.
function grantedCatalogList(personList, granted) {
  const catalogs = [];
  for (const c of personList) {
    const hit = granted.names.get(key(c.name));
    if (!hit) {
      if (granted.truncated) catalogs.push({ ...c, inspire_readable: null }); // a cut listing proves nothing about a catalog it does not name
      continue;
    }
    catalogs.push({ ...c, inspire_readable: hit.inspireReadable, ...(hit.schemasDecide ? { schemas_decide: true } : {}), ...(hit.missing.length ? { partial: { missing: hit.missing } } : {}) });
  }
  return catalogs;
}

// REQ-522: the App state of a catalog the person may only browse (no `partial`: the person must get access first).
const inspireStateOf = (c, granted) => ({ ...c, inspire_readable: granted && granted.names.get(key(c.name)) ? granted.names.get(key(c.name)).inspireReadable : null, ...(granted?.names.get(key(c.name))?.schemasDecide ? { schemas_decide: true } : {}) });

// REQ-522: for the schemas of one catalog, whether the principal can read each, from its effective permissions (one read of the catalog, one per
// schema, the first `cap` schemas). Past the cap, or when Unity Catalog will not say, the state is null.
async function schemaInspireStates(dbFetch, host, token, principal, catalog, schemas, cap = 100) {
  const none = new Map();
  if (!token || !principal || !schemas.length) return none;
  const onCatalog = await heldOn(dbFetch, host, token, catalog, principal);
  await mapLimit(schemas.slice(0, cap), 8, async (s) => { // at most 8 reads in flight: a burst of 100 draws 429s from the workspace
    const held = onCatalog ? await heldOn(dbFetch, host, token, s.full_name, principal, 'schema') : null;
    if (!held) return;
    none.set(s.full_name, (onCatalog.has('ALL_PRIVILEGES') || onCatalog.has('USE_CATALOG')) && readsEverything(held, ['USE_SCHEMA', 'SELECT']));
  });
  return none;
}

// SEC-01 (W2): Inspire's principal is read-only on customer data. Returns the write privileges it holds on the tables, their schemas and their
// catalogs, as [{ type, name, privilege, fix }], where `fix` is the exact statement that removes it. `skip(type, name)` leaves out Inspire's own
// objects. Securables Unity Catalog will not report on are not guessed at.
const WRITE_PRIVILEGES = ['MODIFY', 'MANAGE', 'ALL_PRIVILEGES', 'OWNER'];
const quote = (name) => String(name).split('.').map((p) => `\`${p.replace(/`/g, '')}\``).join('.');
// REQ-803 R1: the write guard's effective-permissions reads are cached 60 s per (host, principal, securable), at most 500 entries.
const HELD_TTL_MS = 60000;
const HELD_CACHE_MAX = 500;
const heldCache = new Map();
async function heldCached(dbFetch, host, token, name, principal, type, fresh = false) {
  const id = `${host}|${principal}|${type}/${name}`;
  const hit = heldCache.get(id);
  if (!fresh && hit && hit.until > Date.now()) return hit.held;
  const held = await heldOn(dbFetch, host, token, name, principal, type);
  if (held) {
    heldCache.delete(id);
    heldCache.set(id, { held, until: Date.now() + HELD_TTL_MS });
    if (heldCache.size > HELD_CACHE_MAX) heldCache.delete(heldCache.keys().next().value);
  }
  return held;
}
async function heldWrites(dbFetch, host, token, principal, tables, skip = () => false, fresh = false) {
  const securables = new Map();
  for (const table of tables) {
    const [c, s] = String(table).replace(/`/g, '').split('.');
    for (const [type, name] of [['catalog', c], ['schema', `${c}.${s}`], ['table', String(table).replace(/`/g, '')]]) {
      if (!skip(type, name)) securables.set(`${type}/${name}`, [type, name]);
    }
  }
  const found = await mapLimit([...securables.values()], 8, async ([type, name]) => { // the workspace throttles effective-permissions bursts (429)
    const held = await heldCached(dbFetch, host, token, name, principal, type, fresh);
    return held ? WRITE_PRIVILEGES.filter((p) => held.has(p)).map((privilege) => ({ type, name, privilege,
      fix: privilege === 'OWNER' ? `ALTER ${type.toUpperCase()} ${quote(name)} OWNER TO <a person or group other than \`${principal}\`>`
        : `REVOKE ${privilege.replace(/_/g, ' ')} ON ${type.toUpperCase()} ${quote(name)} FROM \`${principal}\`` })) : [];
  });
  return found.flat();
}

// SEC-01 (W4): the picker's table rows. `readable(token, name)` is a LIMIT 0 read (tableProbeStatement). The person is probed on every listed
// table and the principal on the tables the person can read; a row is pickable when both can read it. Otherwise `request` says who must ask:
// 'person' (the person cannot read it) or 'inspire' (the principal cannot). Past `cap` tables the rows carry no verdict (nothing is hidden).
const PICKER_PROBE_CAP = 100;
async function pickableRows(rows, { readable, personToken, spToken, cap = PICKER_PROBE_CAP }) {
  if (!personToken) return rows.map((row) => ({ ...row, inspire_readable: null }));
  const checked = rows.slice(0, cap);
  const byName = new Map();
  await Promise.all(checked.map(async (row) => {
    const person = await readable(personToken, row.full_name);
    const sp = person && spToken ? await readable(spToken, row.full_name) : person;
    const inspire = person && spToken ? sp : null; // REQ-522: the App state is only known where the App was probed
    byName.set(row.full_name, { ...(person ? (sp ? { pickable: true } : { pickable: false, request: 'inspire' }) : { pickable: false, request: 'person' }), inspire_readable: inspire });
  }));
  return rows.map((row) => ({ ...row, inspire_readable: null, ...(byName.get(row.full_name) || {}) }));
}

// The permission entry for the partial catalogs, one dialog payload. SEC-18 (c23): `picked` names the catalogs the person is asking about; the ask
// carries only the grants those catalogs miss, never the ~150 catalogs the person merely sees. Without `picked` it carries every partial catalog's.
function partialPermission(catalogs, principal, picked = null) {
  const only = Array.isArray(picked) ? new Set(picked.map((n) => key(n))) : null;
  const statements = catalogs.filter((c) => !only || only.has(key(c.name))).flatMap((c) => (c.partial ? c.partial.missing : []));
  return permissionRequired({ statements, principal, exact: true,
    why: 'The App can see these catalogs but cannot read all of what go/inspire needs in them yet.' });
}

// The catalogs a run's scope names (a catalog, or the catalog of a schema or table) that the principal can no longer read.
// A cut listing proves nothing about a catalog it does not name, so it drops none.
function droppedCatalogs(scopeCatalogs, granted) {
  if (granted.truncated) return [];
  return [...new Set(scopeCatalogs.filter((name) => !granted.names.has(key(name))))];
}

module.exports = { spGrantedCatalogs, readAhead, visibleCatalogNames, grantedCatalogList, inspireStateOf, schemaInspireStates, PICKER_PROBE_CAP, partialPermission, droppedCatalogs, pickableRows, heldOn, heldWrites };
