'use strict';
// d2 (REQ-587 W4, REQ-589): the classification tree. U8 v2 extended up two levels: L1 catalogs (prod or dev, business or technical),
// L2 schemas of the catalogs kept (business or technical), L3 tables of the schemas kept (the existing table classifier in appTableLabels.js).
//   POST /api/inspire/scope/classify { warehouse_id, catalogs?: [], picks?: [fqn], budget_ms? }
//   -> { partial, partial_note?, catalogs: [node], unreadable: [catalog] }, node = { level, name, fqn, in, reason, unsure?, pending?, inherited?, tables, env?, kind?, children }
// Rules (D587-4): names and comments only (information_schema, never a column list or a data row); an unsure node is kept with the reason
// "unsure, kept"; every node has a reason; every node has its table count; tables are packed across schemas, one call per 300; past the per-request cap
// (REQUEST_CAP_MS, only so one HTTP request ends before the proxy limit) no new model call starts, the rest is "Sorting…" and the client calls again. Over 100 tables an unsure node is left out (REQ-786). A failed model call leaves its nodes unsure, never an error.
const { tablePrompt, parseTables } = require('./appTableLabels');
const { replyContent } = require('./appFeedback');
const { readCounts } = require('./scopeCounts');
const RP = require('./routePolicy');
const { within } = require('./answerWithin');
const { isInspireOwnSchema, isInspireOwnName } = require('../../frontend/src/lib/inspireOwnObjects.js');
const { isReadDenied } = require('./inspireImplement');
const { isMetricViewType } = require('./metricViews');

const UNSURE = 'unsure, kept';
const UNSURE_OUT = 'unsure, left out (over 100 tables)';
const OVER = 100;
const PENDING = 'Sorting…';
const CANNOT_READ = 'You cannot read this catalog'; // its own information_schema refuses the read (no USE CATALOG): out, with 0 tables (REQ-593 C3)
const REQUEST_CAP_MS = 45000; // one HTTP request: the Databricks Apps proxy cuts it at about 60 s (UI-03 saw 504s at 345 s)
const READ_SHARE = 0.4; // the information_schema reads may use this share of the budget; the model calls keep the rest
const FOLLOW_READ_SHARE = 0.8;
const BATCH = 300;
const MIN_BATCH = 25;
const AT_ONCE = 4;
// C65-CLS5K (REQ-793): a 300-table call takes about 18 s live, so at 4 at a time a 45 s request finished 8 of a 5,000-table pick's 17 calls and
// Next waited for three requests (127 s). At 9 at a time two waves cover the 17 calls, so one request sorts them; a refused call falls back to the
// next model. (A larger pool would sort past the biggest schemas in one call of a whole metastore, which RC11K5-K00-01 keeps for the follow-up.)
const TABLE_AT_ONCE = 9;
const READ_AT_ONCE = 16; // catalog reads are cheap metadata queries: 200 catalogs must fit the read share, not queue behind 4 workers
const MODEL_TOKENS = 4000;
// REQ-803: one classify session re-asks (follow-ups) many times; each used to re-read the whole catalog's information_schema (~15 s at 5,000 tables).
// A read cache keyed by person + warehouse + sql, short TTL, never shared across people; a failed read is not kept.
const READ_TTL_MS = 5 * 60 * 1000;
function makeReadCache(ttlMs = READ_TTL_MS, now = Date.now) {
  const kept = new Map();
  return (scope, sql, run) => {
    const key = `${scope}\u0000${sql}`;
    const hit = kept.get(key);
    if (hit && now() - hit.at < ttlMs) return hit.promise;
    const promise = Promise.resolve().then(run);
    kept.set(key, { at: now(), promise });
    promise.catch(() => { if (kept.get(key) && kept.get(key).promise === promise) kept.delete(key); });
    return promise;
  };
}
const bt = (name) => `\`${String(name).replace(/`/g, '``')}\``;
const text = (v) => String(v == null ? '' : v).trim();
const sameLine = (v) => text(v).replace(/\s+/g, ' ').slice(0, 200);

// The tree has no user-named tables, so the U8 v2 sentence about them is dropped (it is also noise for a model that reads names only).
const treePrompt = (batch) => tablePrompt(batch, { named: false });
const SENSE = 'Decide from the names and comments only. This prompt is industry-agnostic. When you cannot tell, answer ?.';
function catalogPrompt(items) {
  return 'Classify each Unity Catalog catalog. First its environment: p = prod (the real production data of the business), d = dev (development, test, sandbox, staging, scratch, personal or demo copies). '
    + 'Then its kind: b = business (data about the business itself), t = technical (platform, system, logs, audit, billing or usage metering, lineage, monitoring, internal tooling). '
    + `${SENSE}\n\nCATALOGS:\n${items.map((it, i) => `${i + 1}. ${it.name}${it.comment ? ` | comment: ${it.comment}` : ''}`).join('\n')}\n\n`
    + 'Output ONLY one line per catalog: <number>|<p|d|?>|<b|t|?>. No other text.';
}
function schemaPrompt(catalog, items) {
  return `Classify each schema of one catalog. Kind: b = business (data about the business itself), t = technical (platform, logs, audit, metering, staging, internal tooling). `
    + `A generic name (default, main, public, hub, core) says nothing: answer b unless the name or comment itself says platform, logs, audit, metering or staging. ${SENSE}\n\n`
    + `SCHEMAS of ${catalog}:\n${items.map((it, i) => `${i + 1}. ${it.name}${it.comment ? ` | comment: ${it.comment}` : ''}${it.count ? ` | ${it.count} tables` : ''}`).join('\n')}\n\n`
    + 'Output ONLY one line per schema: <number>|<b|t|?>. No other text.';
}
function parseCatalogs(reply, items) {
  const out = {};
  for (const line of String(reply || '').split('\n')) {
    const m = /^\s*(\d+)\s*\|\s*([pd?])\s*\|\s*([bt?])/.exec(line.toLowerCase());
    const it = m && items[Number(m[1]) - 1];
    if (it && !out[it.name]) out[it.name] = { env: m[2], kind: m[3] };
  }
  return out;
}
function parseSchemas(reply, items) {
  const out = {};
  for (const line of String(reply || '').split('\n')) {
    const m = /^\s*(\d+)\s*\|\s*([bt?])/.exec(line.toLowerCase());
    const it = m && items[Number(m[1]) - 1];
    if (it && !out[it.name]) out[it.name] = m[2];
  }
  return out;
}

const ENV_WORD = { p: 'prod', d: 'dev' };
const KIND_WORD = { b: 'business', t: 'technical' };
const unsureOf = (big) => (big ? { in: false, reason: UNSURE_OUT, unsure: true } : { in: true, reason: UNSURE, unsure: true });
function catalogVerdict(v, picked, big) {
  if (v && v.env === 'd') return { in: !!picked, reason: picked ? 'Picked by you' : 'Dev, test or sandbox catalog', env: 'dev', kind: KIND_WORD[v.kind] || null };
  if (v && v.kind === 't') return { in: false, reason: 'Technical catalog (platform, logs or system)', env: ENV_WORD[v.env] || null, kind: 'technical' };
  if (v && v.env === 'p' && v.kind === 'b') return { in: true, reason: 'Production business catalog', env: 'prod', kind: 'business' };
  return { ...unsureOf(big), env: v ? ENV_WORD[v.env] || null : null, kind: v ? KIND_WORD[v.kind] || null : null };
}
function schemaVerdict(v, big) {
  if (v === 't') return { in: false, reason: 'Technical schema (platform, logs or audit)', kind: 'technical' };
  if (v === 'b') return { in: true, reason: 'Business schema', kind: 'business' };
  return unsureOf(big);
}
function tableVerdict(v, big) {
  if (!v) return unsureOf(big);
  if (v.env === 'dev') return { in: false, reason: 'Dev, test or sandbox copy' };
  if (v.label === 'technical') return { in: false, reason: 'Technical table (platform, logs or audit)' };
  return { in: true, reason: `Business table (${v.label})` };
}

// deps: { query(sql) -> rows[], ask(prompt) -> text (may throw), now() -> ms }.
// REQ-602: onProgress({ done, total }) counts the catalog reads, the catalog call, the schema calls and the table batches; the total is fixed once the catalogs are known (reads + the catalog call), so the bar never moves its denominator.
async function classifyScope(deps, { catalogs: only = [], picks = [], chosen = false, batch = BATCH, budgetMs = REQUEST_CAP_MS, onProgress = () => {} } = {}) {
  const startedAt = deps.now();
  const readSql = (sql) => (deps.cached ? deps.cached(sql, () => deps.query(sql)) : deps.query(sql)); // the per-catalog reads: reused across the follow-ups of one session
  const budget = Number(budgetMs) > 0 ? Number(budgetMs) : REQUEST_CAP_MS;
  let cut = false;
  const over = () => cut || deps.now() - startedAt >= budget;
  // a follow-up (picks) reads only the picked catalogs, so its reads may use more of the budget
  const readShare = (picks || []).length ? FOLLOW_READ_SHARE : READ_SHARE;
  const readOver = () => deps.now() - startedAt >= budget * readShare;
  const left = (share = 1) => budget * share - (deps.now() - startedAt);
  let skipped = { schemas: 0, tables: 0, reads: 0 };
  const count = { done: 0, total: 0 };
  const step = (more = 0, finished = 0) => { count.total += more; count.done += finished; onProgress({ ...count }); };
  // One model call; null when the budget is spent or the call failed (its nodes stay unsure or pending).
  const ask = async (prompt) => {
    if (over()) return { late: true };
    try { return { reply: await within(deps.ask(prompt), left()) }; } catch (err) { if (err.message === 'budget') cut = true; return err.message === 'budget' || over() ? { late: true } : { failed: true }; } // the budget timer can fire a millisecond before the clock reads the budget: its cut is late, never failed
  };
  const pool = async (items, run, size = AT_ONCE) => {
    let next = 0;
    const worker = async () => { while (next < items.length) { const i = next; next += 1; await run(items[i]); } };
    await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  };

  // The catalogs and their table counts come from the scope step's own read (system and __ catalogs are not part of the scope).
  // These two reads are bounded too: an unbounded first read outlives the proxy before the budget is even looked at.
  const first = { late: false };
  // one read of the catalogs (with their comments) serves the counts too: readCounts asks for the same list
  const listing = deps.query('SELECT catalog_name, comment FROM system.information_schema.catalogs');
  const [countRows, listed] = await Promise.all([readCounts((sql) => (/\.catalogs\b/.test(sql) ? listing : deps.query(sql)), budget * readShare, first), within(listing, budget * readShare)]);
  if (first.late) throw new Error('budget');
  const counted = new Map(countRows.map((c) => [c.name, c.tables]));
  const wanted = new Set((only || []).map(text).filter(Boolean));
  // picks (Let me choose): fqns of catalogs, schemas or tables; the tree holds a pick, what is under it, and the parents of a pick.
  const pickList = (picks || []).map(text).filter(Boolean);
  const pickSet = new Set(pickList);
  const parents = new Set(pickList.flatMap((p) => p.split('.').map((_, i, a) => a.slice(0, i).join('.')).filter(Boolean)));
  const under = (fqn) => !pickList.length || pickSet.has(fqn) || fqn.split('.').some((_, i, a) => i && i < a.length && pickSet.has(a.slice(0, i).join('.')));
  const parentOfPick = (fqn) => parents.has(fqn);
  // User input wins (CLAUDE.md section 6): a schema or table the person ticked in Let me choose is never put out by a model verdict.
  const byPick = (fqn, verdict) => (chosen && !verdict.in && pickSet.has(fqn) ? { ...verdict, in: true, reason: 'Picked by you' } : verdict);
  const only_ = (catalog, column) => { // ' AND <column> IN (...)' for the schemas the picks name under this catalog; '' unless the person chose the data (a follow-up of a whole-catalog first call shares that call's cached read), or when a pick is the whole catalog
    const mine = pickList.map((p) => p.split('.')).filter((a) => a[0] === catalog);
    return !chosen || !mine.length || mine.some((a) => a.length < 2) ? '' : ` AND ${column} IN (${[...new Set(mine.map((a) => a[1]))].map((n) => `'${n.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`).join(', ')})`;
  };
  const cats = listed.map((r) => ({ name: text(r.catalog_name), comment: sameLine(r.comment) })).filter((c) => counted.has(c.name) && (!wanted.size || wanted.has(c.name)));
  const big = cats.reduce((n, c) => n + (Number(counted.get(c.name)) || 0), 0) > OVER && !chosen; // over 100 tables an unsure node is left out, unless the person chose the data (Let me choose): what they picked is never dropped

  // names and comments of schemas and tables, per catalog (information_schema only)
  const data = {};
  step(cats.length + 1);
  await pool(cats, async (c) => {
    const schemas = [];
    const tables = {};
    let read = false;
    let late = false;
    let denied = false;
    // a follow-up reads only the catalogs under or above a pick
    if (pickList.length && !under(c.name) && !parentOfPick(c.name)) { data[c.name] = { schemas, tables, read, late }; return step(0, 1); }
    try {
      // the budget also bounds these reads: past it, no new read starts and the catalog stays in the tree, pending (a follow-up reads it)
      if (readOver()) throw new Error('budget');
      // the two reads are independent: start both; only the picked schemas are read when the picks name schemas or tables of this catalog (never the whole catalog)
      const reads = [`SELECT catalog_name, schema_name, comment FROM ${bt(c.name)}.information_schema.schemata WHERE schema_name <> 'information_schema'${only_(c.name, 'schema_name')}`,
        `SELECT table_catalog, table_schema, table_name, table_type, comment FROM ${bt(c.name)}.information_schema.tables WHERE table_schema <> 'information_schema'${only_(c.name, 'table_schema')}`].map((sql) => within(readSql(sql), left(readShare)));
      reads[1].catch(() => {});
      for (const r of await reads[0]) {
        const name = text(r.schema_name);
        if (under(`${c.name}.${name}`) || parentOfPick(`${c.name}.${name}`)) schemas.push({ name, comment: sameLine(r.comment) });
      }
      for (const r of await reads[1]) {
        if (isMetricViewType(r.table_type)) continue;
        if (under(`${c.name}.${text(r.table_schema)}.${text(r.table_name)}`) && !isInspireOwnName(`${c.name}.${text(r.table_schema)}.${text(r.table_name)}`)) (tables[text(r.table_schema)] ||= []).push({ name: text(r.table_name), comment: sameLine(r.comment) });
      }
      read = true;
    } catch (err) { late = err.message === 'budget'; if (late) skipped.reads += 1; denied = isReadDenied(err.message); /* only a permission refusal makes the catalog unreadable; a slow or failed read keeps what was read */ }
    for (const name of Object.keys(tables)) if (!schemas.some((s) => s.name === name)) schemas.push({ name, comment: '' });
    const shown = schemas.filter((s) => s.name && !isInspireOwnSchema(s.name));
    // REQ-649c: schemas visible but not one table readable (no BROWSE/SELECT) and none counted: the same "cannot read this catalog" as a refused read, never a bare "0 tables"
    data[c.name] = { schemas: shown, tables, read, late, unreadable: denied || (read && shown.length > 0 && !Object.keys(tables).length && !(counted.get(c.name) > 0)) };
    step(0, 1);
  }, READ_AT_ONCE);

  // L1
  // a follow-up asks only about the picks themselves: the parents of a pick were sorted by the first call and stay as they were
  const l1Cats = cats.filter((c) => under(c.name));
  const l1 = l1Cats.length ? await ask(catalogPrompt(l1Cats)) : {};
  step(0, 1);
  const catVerdicts = l1.reply != null ? parseCatalogs(l1.reply, l1Cats) : {};
  const nodes = cats.map((c) => {
    const d = data[c.name];
    let verdict = l1.late ? { in: true, reason: PENDING, pending: true, env: null, kind: null } : (under(c.name) ? catalogVerdict(catVerdicts[c.name], wanted.has(c.name), big) : { in: true, reason: UNSURE, env: null, kind: null });
    if (d.late && !verdict.pending) verdict = { ...verdict, in: true, reason: PENDING, pending: true }; // a late read is pending whatever L1 said, so the follow-up reads it
    if (d.unreadable) verdict = { in: false, reason: CANNOT_READ, env: verdict.env, kind: verdict.kind };
    const schemas = d.schemas.map((s) => ({
      level: 'schema', name: s.name, fqn: `${c.name}.${s.name}`, in: false, reason: '', tables: (d.tables[s.name] || []).length, comment: s.comment,
      children: (d.tables[s.name] || []).map((t) => ({ level: 'table', name: t.name, fqn: `${c.name}.${s.name}.${t.name}`, in: false, reason: '', tables: 1, comment: t.comment })),
    }));
    // REQ-649: schemas listed without a single table (a failed, late or empty tables read) would count the catalog as 0: it keeps its counted tables, listed without its schemas
    const listed = schemas.reduce((n, s) => n + s.tables, 0); const full = d.unreadable || listed > 0 || !(counted.get(c.name) > 0);
    return { level: 'catalog', name: c.name, fqn: c.name, ...verdict, tables: full && (d.read || d.unreadable) ? listed : counted.get(c.name), children: full ? schemas : [] };
  });
  const clean = (n) => { delete n.comment; (n.children || []).forEach(clean); };

  const leftOut = (parent, label) => (parent.children || []).forEach((child) => {
    Object.assign(child, { in: false, reason: `${label} left out`, inherited: true });
    leftOut(child, child.level === 'schema' ? 'Schema' : 'Table');
  });

  // L2: the schemas of every catalog kept
  const kept = nodes.filter((n) => n.in);
  nodes.filter((n) => !n.in).forEach((n) => leftOut(n, 'Catalog'));
  await pool(kept, async (cat) => {
    if (!cat.children.length) return;
    const asked = cat.children.filter((s) => under(`${cat.name}.${s.name}`));
    cat.children.filter((s) => !asked.includes(s)).forEach((s) => Object.assign(s, { in: true, reason: UNSURE }));
    if (!asked.length) return;
    const got = await ask(schemaPrompt(cat.name, asked.map((s) => ({ name: s.name, comment: s.comment, count: s.tables }))));
    const verdicts = got.reply != null ? parseSchemas(got.reply, asked) : {};
    // every schema called technical in a catalog kept as business leaves nothing to pick (BUG-C52-CLASSIFY): that verdict is unsure, kept
    const none = got.reply != null && asked.length === cat.children.length && asked.every((s) => verdicts[s.name] === 't');
    asked.forEach((s) => {
      if (none) Object.assign(s, unsureOf(false)); else if (got.late) { Object.assign(s, { in: true, reason: PENDING, pending: true }); skipped.schemas += 1; } else Object.assign(s, byPick(s.fqn, schemaVerdict(verdicts[s.name], big)));
      if (!s.in) leftOut(s, 'Schema');
    });
  });

  // L3: tables of the schemas kept are packed across schemas into batches of BATCH (one call per 300 tables, not one per schema)
  const live = [];
  // the biggest schemas first: a budget that ends early leaves the small ones for the follow-up
  kept.forEach((cat) => cat.children.filter((s) => s.in).sort((a, b) => b.tables - a.tables).forEach((s) => {
    if (s.pending) { s.children.forEach((t) => Object.assign(t, { in: true, reason: PENDING, pending: true })); skipped.tables += s.children.length; } else live.push(...s.children);
  }));
  // a follow-up that sorted nothing (every call cut at the budget) is asked again by the client with a smaller batch: a call that fits the request ends
  const size = Math.min(BATCH, Math.max(MIN_BATCH, Number(batch) || BATCH));
  const slices = Array.from({ length: Math.ceil(live.length / size) }, (_, i) => live.slice(i * size, (i + 1) * size));
  await pool(slices, async (slice) => {
    const batch = slice.map((t) => ({ fqn: t.fqn, comment: t.comment, columns: [] }));
    const got = await ask(treePrompt(batch));
    const labels = got.reply != null ? parseTables(got.reply, batch) : {};
    slice.forEach((t) => {
      if (got.late) { Object.assign(t, { in: true, reason: PENDING, pending: true }); skipped.tables += 1; } else Object.assign(t, byPick(t.fqn, tableVerdict(labels[t.fqn], big)));
    });
  }, TABLE_AT_ONCE);

  nodes.forEach(clean);
  const partial = skipped.schemas + skipped.tables + skipped.reads > 0 || l1.late === true;
  const out = { partial, catalogs: nodes, unreadable: cats.filter((c) => data[c.name].unreadable).map((c) => c.name) };
  if (partial) {
    out.partial_note = `${skipped.schemas} schemas and ${skipped.tables} tables are still being sorted.${skipped.reads ? ` ${skipped.reads} catalog reads are still to do.` : ''}`;
  }
  return out;
}

const fail = (status, message) => Object.assign(new Error(message), { statusCode: status });

const READ_CACHE = makeReadCache();
function registerScopeClassifyRoute(app, deps, { requireToken } = deps) {
  app.post('/api/inspire/scope/classify', requireToken, async (req, res) => {
    try {
      const body = req.body || {};
      const warehouseId = text(body.warehouse_id);
      if (!warehouseId) throw fail(400, 'warehouse_id is required.');
      const query = async (sql) => deps.sqlResultToObjects(await deps.executeSql(req.dbHost, req.dbToken, warehouseId, sql));
      const ask = async (prompt) => {
        const answer = await deps.chatModel(req, [{ role: 'user', content: prompt }], MODEL_TOKENS, { fast: true });
        if (!answer || !answer.got || answer.got.ok === false) throw new Error('the model did not answer');
        return replyContent(answer.got.data);
      };
      const scope = `${RP.forwardedPerson(req.headers || {})}|${warehouseId}`;
      const cached = (sql, run) => READ_CACHE(scope, sql, run);
      let result;
      try {
        result = await deps.labelProgress.track(body.progress_id, RP.forwardedPerson(req.headers || {}), (onProgress) => classifyScope({ query, ask, cached, now: deps.now ? () => deps.now().getTime() : Date.now }, { catalogs: body.catalogs, picks: body.picks, chosen: body.chosen === true, batch: body.batch, budgetMs: body.budget_ms, onProgress }));
      } catch (err) { if (err.message !== 'budget') throw fail(502, 'The catalogs could not be read. Try again.'); result = { partial: true, partial_note: 'The catalogs are still being read.', catalogs: [...new Set([...(body.catalogs || []), ...(body.picks || []).map((p) => String(p).split('.')[0])])].map((name) => ({ level: 'catalog', name, fqn: name, in: true, reason: PENDING, pending: true, tables: 0, children: [] })), unreadable: [] }; } // the first read outran the budget: answer 2xx so the client asks again, never a 5xx
      res.json(result);
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.statusCode ? err.message : 'The catalogs could not be classified. Try again.' });
    }
  });
}

module.exports = { classifyScope, makeReadCache, registerScopeClassifyRoute, UNSURE, PENDING };
