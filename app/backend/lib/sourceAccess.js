const I = require('./inspireImplement');
const { copyAction } = require('../../frontend/src/lib/copyTarget.js');
const P = require('./requestPerson');
const { readableListing, listingsOf } = require('./ucReads');
const { parseExactJson } = require('./exactJson');
const { redactSecrets } = require('./redact');
const { permissionRequired } = require('./permissions');
const { majorityGrants, schemasOfGrants } = require('./grantScope');
const { tablesInSchema } = require('./accessRequest');

// REQ-418: the ABAC policy read (the same read REQ-417 checks READ METADATA with) says whether a table has a row filter or a column mask.
// Documented shape (Unity Catalog, "List policies"): { policies: [{ policy_type, row_filter, column_mask, ... }], next_page_token }, with
// policy_type POLICY_TYPE_ROW_FILTER | POLICY_TYPE_COLUMN_MASK | POLICY_TYPE_DENY | POLICY_TYPE_GRANT. Only a row filter or column mask makes a
// table policied; a deny or grant policy does not. Every page is read until next_page_token is absent.
const ROW_OR_MASK_POLICY_TYPES = ['POLICY_TYPE_ROW_FILTER', 'POLICY_TYPE_COLUMN_MASK'];
const POLICY_PAGE_CAP = 20;

function policyIsRowOrMask(policy) {
  const p = policy && typeof policy === 'object' ? policy : {};
  return ROW_OR_MASK_POLICY_TYPES.includes(p.policy_type) || Boolean(p.row_filter) || Boolean(p.column_mask);
}

// REQ-418: a native row filter (ALTER TABLE SET ROW FILTER) or column mask (SET MASK) shows on the table's own info, not in the ABAC policy list.
function tableInfoIsPolicied(info) {
  const t = info && typeof info === 'object' ? info : {};
  return Boolean(t.row_filter) || (Array.isArray(t.columns) && t.columns.some((c) => c && c.mask));
}

function policyPath(table, pageToken = '') {
  // include_inherited, like the build: a row filter or column mask set on the schema or catalog counts for the table.
  const query = `?include_inherited=true${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`;
  return `/api/2.1/unity-catalog/policies/table/${encodeURIComponent(table)}${query}`;
}


// A scope of N tables is N statements and N policy reads on one warehouse and one API; they go in chunks, a few at a time, so a 100-table check
// answers in seconds. A chunk that fails is read table by table, so each lost table still carries its own reason.
const PROBE_CHUNK = 50;
const POLICY_PARALLEL = 16;
// A scope of thousands of tables answers the policy reads through one rolling pool this wide (a slice of 16 waited for its slowest read).
// C65-CLS5K: live, one read took 0.31-0.34 s at 64 and at 128 wide with no 429, so 4,900 reads take about 13 s at 128 (25 s at 64).
const POLICY_SCOPE_PARALLEL = 128;
async function inPool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

// REQ-803 R3: the tables one reader's probe read in full during this request, so the launch check does not probe them again.
function provenReadable(req, token, warehouseId) {
  const all = req.provenReads || (req.provenReads = new Map());
  const key = `${token}|${warehouseId}`;
  if (!all.has(key)) all.set(key, new Set());
  return all.get(key);
}

function createSourceAccess({ executeSql, sqlResultToObjects, dbFetch, appToken = async () => '', logger = console }) {
  const sqlRows = async (host, token, warehouseId, statement) =>
    sqlResultToObjects(await executeSql(host, token, warehouseId, statement.sql, statement.parameters));

  async function appIdentity(req, token) {
    let me = {};
    try {
      const resp = await dbFetch(req.dbHost, token, P.SCIM_ME_PATH);
      me = resp.ok ? parseExactJson((await resp.text()) || '{}') : {};
    } catch {
      me = {};
    }
    const id = String(me.applicationId || me.userName || '').trim();
    const groups = (Array.isArray(me.groups) ? me.groups : []).map((g) => String((g && (g.display || g.value)) || '').trim()).filter(Boolean);
    return { name: String(me.displayName || '').trim() || id, id, groups };
  }

  const accessRowsOf = (req, token, warehouseId, table) => Promise.resolve()
    .then(() => I.readOutputAccess((asked) => sqlRows(req.dbHost, token, warehouseId, asked), table))
    .catch(() => []);

  // C47-CUJ-C-F03: the grant facts. The person's rows say what the person may grant (mine, can_grant); a person without a privilege on the
  // App cannot see the App's own grants there, so the App's rows (read as the App) are added for what the App already holds. Their `mine`
  // is the App's, never the person's, so it is cleared. Without a separate person sign-in the App's rows alone decide, as before.
  const grantRowsOf = async (req, personToken, appTokenValue, warehouseId, table) => {
    const same = !personToken || personToken === appTokenValue;
    const [own, persons] = await Promise.all([appTokenValue ? accessRowsOf(req, appTokenValue, warehouseId, table) : [], same ? [] : accessRowsOf(req, personToken, warehouseId, table)]);
    return same ? own : [...persons, ...own.map((r) => ({ ...r, mine: false, me: '' }))];
  };

  // REQ-418: the App's service principal token, the one every read uses. The request's own App-identity token stands in when no separate one is
  // configured; a person's token never does.
  const appTokenOf = async (req) => (await appToken()) || (req && req.dbTokenKind !== P.PERSON_TOKEN ? req.dbToken || '' : '');

  const probeOne = (req, reader, warehouseId, table) => sqlRows(req.dbHost, reader, warehouseId, I.tableProbeStatement(table))
    .then(() => { provenReadable(req, reader, warehouseId).add(table); return null; })
    .catch((err) => {
      const reason = I.tableAccessReason(table, err && err.message);
      return reason ? { table, reason, error: String(err.message || '').slice(0, 300) } : null;
    });

  async function probeChunks(req, reader, warehouseId, tables, joined) {
    const chunks = [];
    for (let i = 0; i < tables.length; i += PROBE_CHUNK) chunks.push(tables.slice(i, i + PROBE_CHUNK));
    const done = await inPool(chunks, 4, async (chunk) => {
      if (joined && chunk.length > 1) {
        const sql = chunk.map((t) => `(SELECT 1 FROM ${I.quoteTable(t)} LIMIT 0)`).join(' UNION ALL ');
        if (await sqlRows(req.dbHost, reader, warehouseId, { sql, parameters: null }).then(() => true, () => false)) {
          chunk.forEach((t) => provenReadable(req, reader, warehouseId).add(t));
          return chunk.map(() => null);
        }
      }
      return inPool(chunk, POLICY_PARALLEL, (t) => probeOne(req, reader, warehouseId, t));
    });
    return done.flat();
  }

  // REQ-418, REQ-803: whether the table carries a native row filter or column mask, read as the App. The schema listing the check already made
  // (the per-request cache, one listing per schema) carries each table's row_filter and column masks, so a launch costs no read per table. The check
  // asks it only for tables the App reads: a denied table stops the launch on its grant offer first. A table the listing does not carry reads its own info.
  async function listedInfo(req, table) {
    const token = await appTokenOf(req);
    const [catalog, schema, ...rest] = String(table).replace(/`/g, '').split('.');
    if (!token || !catalog || !schema || !rest.length || typeof req !== 'object') return null;
    try {
      const got = await readableListing(listingsOf(req), dbFetch, req.dbHost, token, catalog, schema);
      const want = `${catalog}.${schema}.${rest.join('.')}`.toLowerCase();
      return (got.items || []).find((t) => t && `${catalog}.${schema}.${t.name}`.toLowerCase() === want) || null;
    } catch {
      return null;
    }
  }

  const warmListings = (req, tables) => Promise.all(tables.map((t) => listedInfo(req, t))).catch(() => []);

  async function nativePolicied(req, app, table) {
    try {
      const info = await listedInfo(req, table);
      if (info) return tableInfoIsPolicied(info);
      const resp = await dbFetch(req.dbHost, app, `/api/2.1/unity-catalog/tables/${encodeURIComponent(table)}`);
      return resp.ok && tableInfoIsPolicied(parseExactJson((await resp.text()) || '{}'));
    } catch {
      return false;
    }
  }

  // { unreadable, policied }: whether the App could read the table's ABAC policies, and whether the table has a row filter or column mask.
  async function abacRead(req, app, table) {
    try {
      let policied = false;
      let token = '';
      for (let page = 0; page < POLICY_PAGE_CAP; page += 1) {
        const resp = await dbFetch(req.dbHost, app, policyPath(table, token));
        if (resp.status === 404) return { unreadable: false, policied };
        if (!resp.ok) {
          // REQ-669: nobody can grant READ METADATA on the Databricks-owned samples catalog, and no row filter or mask exists there.
          if (I.builtInSampleTable(table)) return { unreadable: false, policied: false };
          const body = await resp.text().catch(() => '');
          logger.warn(`[SOURCE-ACCESS] the App could not read the ABAC policies of ${table} (HTTP ${resp.status}): ${redactSecrets(body).slice(0, 300)}`);
          return { unreadable: true, policied: false };
        }
        const body = parseExactJson((await resp.text()) || '{}');
        if ((Array.isArray(body.policies) ? body.policies : []).some(policyIsRowOrMask)) policied = true;
        token = String(body.next_page_token || '');
        if (!token) break;
      }
      const probed = req.appProbe && req.appProbe.tables.indexOf(table);
      const appReads = !(probed >= 0) || !(await req.appProbe.done)[probed];
      return { unreadable: false, policied: policied || (appReads && await nativePolicied(req, app, table)) };
    } catch (error) {
      logger.warn(`[SOURCE-ACCESS] the App could not read the ABAC policies of ${table}: ${redactSecrets(String((error && error.message) || error)).slice(0, 300)}`);
      return { unreadable: true, policied: false };
    }
  }

  function unverifiedOffer(tables) {
    return { tables, app: { name: '', id: '' }, grants: [], can_grant: false, builtin: [],
      text: 'go/inspire cannot check what the App can read right now, so the build waits. Try again in a moment' };
  }

  // The tables whose policies show a row filter or column mask, read as the App, a few at a time (no table probe: the launch's own probes cover reads).
  async function policiedOf(req, tables) {
    const reader = await appTokenOf(req);
    if (!reader) return [];
    const reads = await inPool(tables, POLICY_SCOPE_PARALLEL, (t) => abacRead(req, reader, t));
    return tables.filter((_t, i) => reads[i].policied);
  }

  // REQ-418: what the App's service principal can read of the tables, and which of them carry a row filter or column mask. Every read is the
  // App's own; a person's grants are never asked. The person's sign-in is used only to run a grant (grantSourceAccess, appReads).
  // REQ-408: `scope.wholeCatalogs` are the catalogs the run picked whole; the offer's dialog asks at catalog level for them.
  // REQ-1260: `scope` may be a function; it runs only when an offer is built, so a check whose sources all read never pays its SQL.
  async function sourceAccess(req, warehouseId, tables, job = 'build', scope = {}, perTable = false) {
    const probeTables = (r, reader, wh, list) => {
      const done = probeChunks(r, reader, wh, list, !perTable);
      r.appProbe = { tables: list, done: done.catch(() => []) };
      return done;
    };
    const app = await appTokenOf(req);
    const reader = app;
    if (!reader) return { missing: [], policied: [], app_unreadable: unverifiedOffer(tables) };
    // REQ-324: the probes and the policy reads are independent of each other, so they run together, not one after another.
    const [probes, reads] = await Promise.all([probeTables(req, reader, warehouseId, tables), inPool(tables, POLICY_PARALLEL, (t) => abacRead(req, reader, t))]);
    const lost = probes.filter(Boolean);
    const policyLost = tables.filter((_t, i) => reads[i].unreadable);
    const policied = tables.filter((_t, i) => reads[i].policied);
    if (!lost.length && !policyLost.length) return { missing: [], policied, app_unreadable: null, sample_copies: [] };
    const who = await appIdentity(req, reader);
    // A table that is gone is missing, never a grant the App lacks: only a read the App is denied can be offered (REQ-418).
    const gone = lost.filter((m) => m.reason === 'not found');
    const denied = lost.filter((m) => m.reason !== 'not found').map((m) => m.table);
    const grantable = [...new Set([...denied, ...policyLost])];
    // REQ-669: nobody can grant on the samples catalog. A sample the person can read is copied by the build (copySamples), so it is no refusal.
    const samples = grantable.filter((t) => I.builtInSampleTable(t));
    const personToken = P.forwardedTokenOf(req);
    const personReads = await Promise.all(samples.map((t) => (personToken
      ? sqlRows(req.dbHost, personToken, warehouseId, I.tableProbeStatement(t)).then(() => true, () => false) : false)));
    const copies = samples.filter((_t, i) => personReads[i]);
    const builtIn = samples.filter((t) => !copies.includes(t));
    const shareable = grantable.filter((t) => !samples.includes(t));
    const unlisted = (m) => !samples.includes(m.table);
    if (!shareable.length) {
      // Only gone tables (and no denied read) leaves nothing for the App to be granted: no offer at all.
      if (!builtIn.length) return { missing: gone, policied, app_unreadable: null, sample_copies: copies };
      return { missing: lost.filter(unlisted), policied, sample_copies: copies, app_unreadable: { tables: builtIn, app: { name: who.name, id: who.id },
        grants: [], can_grant: false, builtin: builtIn, text: I.builtInSampleMessage(builtIn) } };
    }
    // The grant rows: the signed-in person's (whether that person may grant, can_grant, the grant authority) plus the App's own (what it
    // already holds, C47-CUJ-C-F03). The reads themselves stay the App's (REQ-418).
    const rows = await Promise.all(shareable.map((t) => grantRowsOf(req, P.forwardedTokenOf(req), app, warehouseId, t)));
    // The live policy refusal is the truth for READ METADATA: it is asked for even where the grant rows say it is held.
    const offer = I.appReadGrantsOffer(shareable, shareable.map((t, i) => I.accessPlan(t, rows[i], who.id, { needs: I.IMPLEMENT_SOURCE_NEEDS,
      refused: policyLost.includes(t) ? I.IMPLEMENT_ABAC_READ_NEEDS.map(([privilege]) => privilege) : [] })), who);
    const message = I.appUnreadableMessage(offer, job);
    // REQ-131, REQ-260: the exact GRANT statements travel as the Permission Required entry the App raises; the prose names the dialog
    const lister = P.forwardedTokenOf(req) || app;
    const call = async (path) => {
      try {
        const resp = await dbFetch(req.dbHost, lister, path);
        return { ok: resp.ok, data: resp.ok ? parseExactJson((await resp.text()) || '{}') : null };
      } catch {
        return { ok: false, data: null };
      }
    };
    const schemas = offer.grants.length ? schemasOfGrants(offer.grants) : [];
    const totals = Object.fromEntries(await Promise.all(schemas.map(async (s) => [s.toLowerCase(), await tablesInSchema(call, s)])));
    const permissions = offer.grants.length ? [permissionRequired({ statements: majorityGrants(offer.grants, totals), principal: who.id, wholeCatalogs: ((typeof scope === 'function' ? await scope() : scope) || {}).wholeCatalogs || [],
      why: 'go/inspire reads these source tables as the go/inspire App, the same for every person.' })] : [];
    const opener = policyLost.length ? `${I.abacUnreadableSentence(who.name || who.id, { app: true })}. ${message.charAt(0).toUpperCase()}${message.slice(1)}` : message;
    const text = opener + (builtIn.length ? `. ${I.builtInSampleMessage(builtIn)}` : '');
    // A table the App cannot read that a grant can cover is an offer, not a missing table (REQ-418: the App's own read decides).
    return { missing: lost.filter((m) => !shareable.includes(m.table) && unlisted(m)), policied, sample_copies: copies, app_unreadable: { ...offer, permissions, builtin: builtIn, text } };
  }

  // REQ-669: the build copies each picked sample the App cannot read into the schema it writes to, as the person who can read it, grants the
  // App on the copy and points the source at it. Returns the spec with data.tables set; the spec is unchanged when nothing needs a copy.
  async function copySamples(req, warehouseId, spec, involved) {
    const picks = I.sourcePicks(spec, involved).filter((p) => I.builtInSampleTable(p.chosen));
    const app = await appTokenOf(req);
    const person = P.forwardedTokenOf(req);
    const resultTable = spec && spec.config && spec.config.result_table;
    if (!picks.length || !app || !person || !resultTable) return spec;
    const unread = await Promise.all(picks.map((p) => sqlRows(req.dbHost, app, warehouseId, I.tableProbeStatement(p.chosen)).then(() => false, () => true)));
    const todo = picks.filter((_p, i) => unread[i]);
    if (!todo.length) return spec;
    const collision = I.sampleCopyCollision(resultTable, todo.map((t) => t.chosen));
    if (collision) throw I.badRequest(collision);
    const who = await appIdentity(req, app);
    const tables = { ...((spec.data && spec.data.tables) || {}) };
    for (const { original, chosen } of todo) {
      const copy = I.sampleCopyTarget(resultTable, chosen);
      const schema = I.quoteTable(copy).split('.').slice(0, 2).join('.');
      const [catalog, schemaName, copyName] = copy.split('.');
      const listed = (statement, name) => sqlRows(req.dbHost, person, warehouseId, { sql: statement }).then((rows) => rows.some((r) => Object.values(r).some((v) => String(v).toLowerCase() === name.toLowerCase())), () => false);
      const schemaExists = await listed(`SHOW SCHEMAS IN \`${catalog.replace(/`/g, '')}\` LIKE '${schemaName.replace(/'/g, "''")}'`, schemaName);
      const copyExists = schemaExists && await listed(`SHOW TABLES IN ${schema} LIKE '${copyName.replace(/'/g, "''")}'`, copyName);
      const canCreateSchema = schemaExists || await executeSql(req.dbHost, person, warehouseId, `CREATE SCHEMA IF NOT EXISTS ${schema}`).then(() => true, () => false);
      const action = copyAction({ copyExists, schemaExists, canCreateSchema });
      if (action === 'plain-message') {
        throw new Error(`go/inspire could not create the schema ${schema.replace(/`/g, '')} to copy ${chosen} into. Ask your data owner to let you create it, or pick another results location.`);
      }
      if (action !== 'reuse-existing') await executeSql(req.dbHost, person, warehouseId, `CREATE TABLE IF NOT EXISTS ${I.quoteTable(copy)} AS SELECT * FROM ${I.quoteTable(chosen)}`);
      if (who.id) await executeSql(req.dbHost, person, warehouseId, `GRANT SELECT ON TABLE ${I.quoteTable(copy)} TO \`${who.id}\``); // PERMISSION_DIALOG: SQL run for the person, never shown
      tables[original] = copy;
    }
    return { ...spec, data: { ...(spec.data || {}), tables } };
  }

  async function runPersonGrants(req, token, warehouseId, statements) {
    const ran = [];
    const failed = [];
    for (const sql of statements) {
      try {
        await executeSql(req.dbHost, token, warehouseId, sql);
        ran.push(sql);
      } catch (err) {
        failed.push(`${sql}: ${String((err && err.message) || err).slice(0, 200)}`);
      }
    }
    return { ran, failed };
  }

  async function abacGrantsOf(req, token, warehouseId, tables) {
    const who = await appIdentity(req, await appTokenOf(req));
    const shareable = tables.filter((t) => !I.builtInSampleTable(t));
    if (!shareable.length || !who.id) return { grants: [], gaps: [] };
    const appTok = await appTokenOf(req);
    const rows = await Promise.all(shareable.map((t) => grantRowsOf(req, token, appTok, warehouseId, t)));
    const needs = [...I.IMPLEMENT_READ_NEEDS, ...I.IMPLEMENT_ABAC_READ_NEEDS];
    const plans = shareable.map((t, i) => I.accessPlan(t, rows[i], who.id, { needs }));
    return {
      grants: [...new Set(plans.flatMap((p) => p.grants.map((g) => I.grantSql(g, who.id))))],
      gaps: shareable.flatMap((table, i) => (plans[i].gaps.length
        ? [{ table, owner: plans[i].gaps[0].owner || '', grants: plans[i].gaps.map((g) => I.grantSql(g, who.id)) }] : [])),
    };
  }

  async function grantSourceAccess(req, token, warehouseId, tables, job = 'build', scope = {}) {
    const before = await sourceAccess(req, warehouseId, tables, job, scope);
    const offer = before.app_unreadable;
    const abac = await abacGrantsOf(req, token, warehouseId, tables);
    // A person who cannot grant runs no grant: the offer names the owner (can_grant false), and so does the ABAC plan.
    const mayGrant = !offer || offer.can_grant;
    const readGrants = offer && mayGrant ? offer.grants : [];
    const statements = [...new Set([...readGrants, ...(mayGrant ? abac.grants : [])])];
    if (!statements.length) {
      if (offer && !offer.can_grant) {
        const err = I.badRequest(offer.text, 403);
        err.details = { app_unreadable: offer };
        throw err;
      }
      return { granted: 0, ran: [], failed: [], missing_tables: before.missing, app_unreadable: offer || null, abac_gaps: abac.gaps };
    }
    const { ran, failed } = await runPersonGrants(req, token, warehouseId, statements);
    const after = await sourceAccess(req, warehouseId, tables, job, scope);
    const left = await abacGrantsOf(req, token, warehouseId, tables);
    return { granted: ran.length, ran, failed, missing_tables: after.missing, app_unreadable: after.app_unreadable, abac_gaps: left.gaps };
  }

  // Who may open a user-authorization App right now, read from its sharing so a viewer shared later is included.
  async function audienceOf(req, token, appName) {
    const path = `/api/2.0/permissions/apps/${encodeURIComponent(appName)}`;
    let resp = await dbFetch(req.dbHost, token, path);
    // The App's service principal created the App and manages it: a person it refuses is answered from the App's own read, the same audience.
    const own = resp.status === 403 ? await appTokenOf(req) : '';
    if (own && own !== token) resp = await dbFetch(req.dbHost, own, path);
    if (!resp.ok) {
      const err = I.badRequest(`go/inspire could not read who may open the App ${appName} (HTTP ${resp.status}), so it cannot check its data.`, resp.status < 500 ? resp.status : 500);
      // C47-CUJ-C-F13: a refusal to a person who does not manage the App is an expected state the route answers, not an error.
      err.audienceUnknown = resp.status === 403;
      throw err;
    }
    const acl = parseExactJson((await resp.text()) || '{}');
    return I.appGrantees(I.appAudience(acl), I.appOwnerGroups(acl));
  }

  // The one derivation the card, Check again and Grant share for the service principal: the live plan of each table for the
  // principal read from its token (IMPLEMENT_SOURCE_NEEDS, READ METADATA included), with the rows the card reads.
  // REQ-301: the identity id (SCIM) of each person who may open the App. Unity Catalog reports an owner by that id, so a person who owns
  // an object is recognised as its owner by id as well as by email. A lookup that fails leaves the email as the only identity.
  async function identityIdsOf(req, token, principals) {
    const ids = {};
    await Promise.all(principals.filter((p) => p.includes('@')).map(async (p) => {
      try {
        const resp = await dbFetch(req.dbHost, token, `/api/2.0/preview/scim/v2/Users?filter=${encodeURIComponent(`userName eq "${p}"`)}&count=1`);
        if (!resp.ok) return;
        const id = String(((parseExactJson((await resp.text()) || '{}').Resources || [])[0] || {}).id || '').trim();
        if (id) ids[p] = [id];
      } catch {
        // the id is unknown: the owner check keeps the email
      }
    }));
    return ids;
  }

  async function appReadsLeftOf(req, token, warehouseId, record, principals, who) {
    if (record.objects) {
      // The App's own objects (its Data Filters views and reasons view): a user-authorization App reads them as each person who
      // may open it, a service-principal App as its live service principal. Both are the same derivation.
      const rows = await Promise.all(record.tables.map((t) => accessRowsOf(req, token, warehouseId, t.table)));
      const aliases = record.mode === 'user' ? await identityIdsOf(req, token, principals) : {};
      return I.appReadsLeftFor(record, principals, rows, aliases);
    }
    const rows = await Promise.all(record.tables.map((t) => accessRowsOf(req, token, warehouseId, t.table)));
    const tables = record.tables.map((t) => t.table);
    return I.appReadsLeft(record, tables, tables.map((t, i) => I.accessPlan(t, rows[i], who.id, { needs: I.IMPLEMENT_SOURCE_NEEDS })), who.id);
  }

  // The service principal of the App Inspire built, read from the platform's App record with the person's own token. It is
  // never the Inspire host's identity: grants on a built App's data go to the App that reads them.
  async function builtAppIdentity(req, token, appName) {
    const resp = await dbFetch(req.dbHost, token, `/api/2.0/apps/${encodeURIComponent(appName)}`);
    if (!resp.ok) {
      const err = I.badRequest(`go/inspire could not read the App ${appName} (HTTP ${resp.status}), so it cannot tell what reads its data. Try again in a minute.`, resp.status < 500 ? resp.status : 500);
      // REQ-089: the built App no longer exists (404): nothing to grant. A caller that asks for a quiet answer gets a plain 200.
      err.appGone = resp.status === 404;
      throw err;
    }
    const app = parseExactJson((await resp.text()) || '{}');
    const id = String(app.service_principal_client_id || '').trim();
    if (!id) throw I.badRequest(`The App ${appName} is not ready yet, so go/inspire has not given it access. Try again in a minute.`, 409);
    return { id, name: String(app.service_principal_name || '') };
  }

  // REQ-418: a built App on the service principal is read and granted for as that principal; a per-user App is read as each person, and a
  // grant is always run with the signed-in person's own sign-in (the person who holds the right to grant it).
  async function appReads(req, warehouseId, record, grant) {
    const person = P.forwardedTokenOf(req);
    const user = record.mode === 'user';
    const reader = user ? person : await appTokenOf(req);
    if (!reader) throw I.badRequest(user ? I.IMPLEMENT_GRANT_NO_SIGN_IN : I.IMPLEMENT_APP_TOKEN_MISSING, 401);
    const who = user ? null : await builtAppIdentity(req, reader, record.app_name);
    const principals = user ? await audienceOf(req, reader, record.app_name) : [who.id];
    // A user-authorization App's audience is granted its App-owned views only, never a source table it reads directly.
    const grantable = (left) => (record.objects ? I.appReadsGrantableFor(left, principals, user ? record.views : null) : I.appReadsGrantable(left, who && who.id));
    const before = await appReadsLeftOf(req, reader, warehouseId, record, principals, who);
    if (!grant) return { left: before, ran: [], failed: [], principals, app: who };
    if (!person) throw I.badRequest(I.IMPLEMENT_GRANT_NO_SIGN_IN, 401);
    const statements = grantable(before);
    const { ran, failed } = await runPersonGrants(req, person, warehouseId, statements);
    return { left: ran.length ? await appReadsLeftOf(req, reader, warehouseId, record, principals, who) : before, ran, failed, principals, app: who };
  }

  return { accessRowsOf, appIdentity, appReads, appTokenOf, copySamples, grantSourceAccess, policiedOf, runPersonGrants, sourceAccess, warmListings };
}

module.exports = { createSourceAccess, provenReadable };
