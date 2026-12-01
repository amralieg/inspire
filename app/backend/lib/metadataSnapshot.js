'use strict';
// REQ-593e: the App reads every piece of metadata a run needs (schemas, tables, columns, keys, tags) as the signed-in person, once, at launch.
// The job (the App's service principal) loads this snapshot instead of reading information_schema, so it never sees a table the person cannot.
const { ucMetadataParts } = require('./ucReads');

const INSPIRE_METADATA_SNAPSHOT_PARAM = 'inspire_metadata_snapshot';
const SNAPSHOT_FOLDER = '.inspire_snapshots';
const BIGINT = new Set(['LONG', 'INT', 'SHORT', 'BYTE', 'BIGINT', 'INTEGER']);

// view -> [schema column, table column or '']; the columns are those DataLoader reads.
const VIEWS = {
  schemata: { schema: 'schema_name', table: '', cols: ['catalog_name', 'schema_name'] },
  tables: { schema: 'table_schema', table: 'table_name', cols: ['table_catalog', 'table_schema', 'table_name', 'table_type', 'comment', 'data_source_format', 'last_altered'] },
  columns: { schema: 'table_schema', table: 'table_name', cols: ['table_catalog', 'table_schema', 'table_name', 'column_name', 'data_type', 'comment', 'is_nullable', 'ordinal_position'] },
  table_constraints: { schema: 'table_schema', table: 'table_name', cols: ['constraint_catalog', 'constraint_schema', 'constraint_name', 'table_catalog', 'table_schema', 'table_name', 'constraint_type'] },
  key_column_usage: { schema: 'table_schema', table: 'table_name', cols: ['constraint_catalog', 'constraint_schema', 'constraint_name', 'table_catalog', 'table_schema', 'table_name', 'column_name', 'ordinal_position', 'position_in_unique_constraint'] },
  referential_constraints: { schema: 'constraint_schema', table: '', cols: ['constraint_catalog', 'constraint_schema', 'constraint_name', 'unique_constraint_catalog', 'unique_constraint_schema', 'unique_constraint_name'] },
  table_tags: { schema: 'schema_name', table: 'table_name', cols: ['catalog_name', 'schema_name', 'table_name', 'tag_name', 'tag_value'] },
  column_tags: { schema: 'schema_name', table: 'table_name', cols: ['catalog_name', 'schema_name', 'table_name', 'column_name', 'tag_name', 'tag_value'] },
  row_filters: { schema: 'table_schema', table: 'table_name', cols: ['table_catalog', 'table_schema', 'table_name'] },
  column_masks: { schema: 'table_schema', table: 'table_name', cols: ['table_catalog', 'table_schema', 'table_name'] },
};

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

async function readView(executeSql, host, token, warehouseId, catalog, view, entries) {
  const sql = `SELECT ${VIEWS[view].cols.join(', ')} FROM ${quoteId(catalog)}.\`information_schema\`.\`${view}\`${whereOf(view, entries)}`;
  const result = await executeSql(host, token, warehouseId, sql);
  const columns = (result.manifest && result.manifest.schema && result.manifest.schema.columns) || [];
  const numeric = columns.map((c) => BIGINT.has(String(c.type_name || '').toUpperCase()));
  return {
    columns: columns.map((c, i) => [c.name, numeric[i] ? 'bigint' : 'string']),
    rows: ((result.result && result.result.data_array) || []).map((row) => row.map((v, i) => (v != null && numeric[i] ? Number(v) : v))),
  };
}

async function buildMetadataSnapshot({ executeSql, host, warehouseId, personToken, scope }) {
  const catalogs = {};
  for (const [catalog, entries] of Object.entries(scopeByCatalog(scope))) {
    catalogs[catalog] = {};
    for (const view of Object.keys(VIEWS)) catalogs[catalog][view] = await readView(executeSql, host, personToken, warehouseId, catalog, view, entries);
  }
  return { version: 1, catalogs };
}

// Writes the snapshot under the run's output folder with the App's own token; returns the path the job reads.
async function snapshotForLaunch({ host, warehouseId, personToken, appToken, scope, folder, session, executeSql, dbFetch }) {
  const snapshot = await buildMetadataSnapshot({ executeSql, host, warehouseId, personToken, scope });
  const path = `${String(folder).replace(/\/+$/, '')}/${SNAPSHOT_FOLDER}/${String(session || Date.now()).replace(/[^\w.-]/g, '_')}.json`;
  const text = JSON.stringify(snapshot);
  const volume = path.startsWith('/Volumes/');
  const wsPath = path.replace(/^\/Workspace/, '');
  const [call, body] = volume
    ? [`/api/2.0/fs/files${path}?overwrite=true`, { content: text }]
    : ['/api/2.0/workspace/import', { path: wsPath, format: 'AUTO', overwrite: true, content: Buffer.from(text).toString('base64') }];
  // Workspace import needs its folder to exist (mkdirs makes the parents too); a volume PUT makes its own.
  if (!volume) await dbFetch(host, appToken, '/api/2.0/workspace/mkdirs', { method: 'POST', body: JSON.stringify({ path: wsPath.replace(/\/[^/]+$/, '') }) });
  const response = await dbFetch(host, appToken, call, { method: volume ? 'PUT' : 'POST', body: volume ? text : JSON.stringify(body) });
  if (!response.ok) throw Object.assign(new Error(`Inspire could not save the metadata it read as you (HTTP ${response.status})`), { statusCode: 502 });
  return { path: volume ? path : (path.startsWith('/Workspace') ? path : `/Workspace${path}`), snapshot };
}

module.exports = { INSPIRE_METADATA_SNAPSHOT_PARAM, buildMetadataSnapshot, snapshotForLaunch };
