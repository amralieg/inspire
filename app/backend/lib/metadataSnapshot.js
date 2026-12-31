'use strict';
// REQ-593a (C47-S01): the App reads the metadata a Discover run needs (schemata, tables, columns, keys, tags) as the signed-in person, once, at
// launch, and the job loads this snapshot instead of reading information_schema as its own principal. It never sees what the person cannot.
// File format (gzip, JSON lines; the contract of the agent's parse_metadata_snapshot): one object per information_schema row,
// {"view": <view name>, <that view's columns>}. The catalog is the row's own catalog column.
const zlib = require('node:zlib');
const gzip = require('node:util').promisify(zlib.gzip);
const { ucMetadataParts } = require('./ucReads');

const SNAPSHOT_FOLDER = '.inspire_snapshots';

// view -> schema column, table column ('' = none) and the columns DataLoader reads.
const VIEWS = {
  schemata: { schema: 'schema_name', table: '', cols: ['catalog_name', 'schema_name'] },
  tables: { schema: 'table_schema', table: 'table_name', cols: ['table_catalog', 'table_schema', 'table_name', 'table_type', 'comment', 'data_source_format', 'last_altered'] },
  columns: { schema: 'table_schema', table: 'table_name', cols: ['table_catalog', 'table_schema', 'table_name', 'column_name', 'data_type', 'comment', 'is_nullable', 'ordinal_position'] },
  table_constraints: { schema: 'table_schema', table: 'table_name', cols: ['constraint_catalog', 'constraint_schema', 'constraint_name', 'table_catalog', 'table_schema', 'table_name', 'constraint_type'] },
  key_column_usage: { schema: 'table_schema', table: 'table_name', cols: ['constraint_catalog', 'constraint_schema', 'constraint_name', 'table_catalog', 'table_schema', 'table_name', 'column_name', 'ordinal_position', 'position_in_unique_constraint'] },
  referential_constraints: { schema: 'constraint_schema', table: '', cols: ['constraint_catalog', 'constraint_schema', 'constraint_name', 'unique_constraint_catalog', 'unique_constraint_schema', 'unique_constraint_name'] },
  table_tags: { schema: 'schema_name', table: 'table_name', cols: ['catalog_name', 'schema_name', 'table_name', 'tag_name', 'tag_value'] },
  column_tags: { schema: 'schema_name', table: 'table_name', cols: ['catalog_name', 'schema_name', 'table_name', 'column_name', 'tag_name', 'tag_value'] },
};

// What a person is told when the launch cannot hand the job its snapshot: the missing piece and the next step, in plain words (the job words its own missing-piece refusals).
const SNAPSHOT_FAILED_MESSAGE = 'go/inspire could not read the details of your tables as you, so the run did not start. Check that you can still read them, then Launch again.';

const quoteId = (s) => `\`${String(s).replace(/`/g, '``')}\``;
const quoteLit = (s) => `'${String(s).replace(/'/g, "''")}'`;

// The scope of each catalog: null = the whole catalog, else [{ schema, tables: null | [names] }].
function scopeByCatalog(scope) {
  const { catalogs, schemas, tables } = ucMetadataParts(scope);
  const out = {};
  for (const c of catalogs) out[c] = null;
  for (const s of schemas) { const [c, sc] = s.split('.'); if (out[c] !== null) (out[c] = out[c] || []).push({ schema: sc, tables: null }); }
  for (const t of tables) {
    const [c, sc, tb] = t.split('.');
    if (out[c] === null) continue;
    const list = (out[c] = out[c] || []);
    const hit = list.find((e) => e.schema === sc);
    if (!hit) list.push({ schema: sc, tables: [tb] });
    else if (hit.tables) hit.tables.push(tb);
  }
  return out;
}

function whereOf(view, entries) {
  if (entries === null) return '';
  const { schema, table } = VIEWS[view];
  const one = (e) => `(lower(${schema}) = ${quoteLit(e.schema.toLowerCase())}${e.tables && table ? ` AND lower(${table}) IN (${e.tables.map((t) => quoteLit(t.toLowerCase())).join(', ')})` : ''})`;
  return ` WHERE ${entries.map(one).join(' OR ')}`;
}

// One SELECT per view per catalog; executeSql pages the result (chunks, and EXTERNAL_LINKS past the inline limit).
async function readView(executeSql, host, token, warehouseId, catalog, view, entries) {
  const sql = `SELECT ${VIEWS[view].cols.join(', ')} FROM ${quoteId(catalog)}.\`information_schema\`.\`${view}\`${whereOf(view, entries)}`;
  const result = await executeSql(host, token, warehouseId, sql);
  return (result.result && result.result.data_array) || [];
}

// Reads every view for the scope with the person's token and returns the gzip JSON lines.
async function buildMetadataSnapshot({ executeSql, host, warehouseId, personToken, scope }) {
  const byCatalog = scopeByCatalog(scope);
  const names = Object.keys(byCatalog);
  const lines = [];
  for (const catalog of names) {
    const got = await Promise.all(Object.keys(VIEWS).map((view) => readView(executeSql, host, personToken, warehouseId, catalog, view, byCatalog[catalog])));
    Object.keys(VIEWS).forEach((view, i) => {
      const keys = VIEWS[view].cols.map((c) => `,${JSON.stringify(c)}:`);
      for (const row of got[i]) lines.push(`{"view":"${view}"${keys.map((k, n) => k + JSON.stringify(row[n] ?? null)).join('')}}`);
    });
  }
  return { gz: await gzip(lines.length ? `${lines.join('\n')}\n` : ''), rows: lines.length };
}

// Saves the snapshot in the person's run folder with the person's token (the run check already proved the folder is theirs); returns the path the job reads.
async function snapshotForLaunch({ host, warehouseId, personToken, scope, folder, session, plan = '', executeSql, dbFetch }) {
  const { gz } = await buildMetadataSnapshot({ executeSql, host, warehouseId, personToken, scope });
  const path = `${String(folder).replace(/\/+$/, '')}/${SNAPSHOT_FOLDER}/${`${session || Date.now()}${plan ? `_${plan}` : ''}`.replace(/[^\w.-]/g, '_')}.jsonl.gz`;
  const volume = path.startsWith('/Volumes/');
  const wsPath = path.replace(/^\/Workspace/, '');
  const put = () => dbFetch(host, personToken, '/api/2.0/workspace/import', { method: 'POST', body: JSON.stringify({ path: wsPath, format: 'AUTO', overwrite: true, content: gz.toString('base64') }) });
  let response = volume
    ? await dbFetch(host, personToken, `/api/2.0/fs/files${path}?overwrite=true`, { method: 'PUT', body: gz, headers: { 'Content-Type': 'application/octet-stream' } })
    : await put();
  // The import does not create its parent folder: only a first launch in this run folder needs the mkdirs (a 404 on the parent), so a later launch makes no extra write call.
  if (!volume && response.status === 404) {
    await dbFetch(host, personToken, '/api/2.0/workspace/mkdirs', { method: 'POST', body: JSON.stringify({ path: wsPath.replace(/\/[^/]+$/, '') }) });
    response = await put();
  }
  if (!response.ok) throw Object.assign(new Error(SNAPSHOT_FAILED_MESSAGE), { statusCode: 502 });
  return volume || path.startsWith('/Workspace') ? path : `/Workspace${path}`;
}

module.exports = { VIEWS, SNAPSHOT_FAILED_MESSAGE, buildMetadataSnapshot, snapshotForLaunch };
