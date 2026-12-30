// The search hits (one row per table and column, from the column search route) as one flat list of matching columns (REQ-384).
// Exact names come first, then names that start with the text, then names that contain it; then by column name, then by table.
// `first` marks the first row of a column name, and `sameTables` lists every table that has that name (for Apply to all).
export function filtersInUse(tables, rowsOf) {
  return tables.flatMap((table) => rowsOf(table).map((f, index) => ({ table, f, index })).filter(({ f }) => f && f.column));
}

import { columnKindOf } from './tableScope.js';

export const actionsOf = (type) => (columnKindOf(type) === 'categorical' ? ['Row filter', 'Load groups'] : ['Row filter']);

export const termOf = (q) => q.trim().replace(/^\*|\*$/g, '').trim().toLowerCase();

const isColumnRow = (row) => typeof row?.column === 'string' && row.column !== '';

export const SEARCH_TABLE_LIMIT = 40;
export function capTables(rows, max = SEARCH_TABLE_LIMIT) {
  const tables = [...new Set(rows.map((r) => r.table))];
  if (tables.length <= max) return { rows, tablesTotal: tables.length, capped: false };
  const keep = new Set(tables.slice(0, max));
  return { rows: rows.filter((r) => keep.has(r.table)), tablesTotal: tables.length, capped: true };
}

export function hitRowsOf(allRows, q) {
  const rows = allRows.filter(isColumnRow);
  const term = termOf(q);
  const tablesOf = new Map();
  for (const row of rows) {
    const key = row.column.toLowerCase();
    if (!tablesOf.has(key)) tablesOf.set(key, []);
    tablesOf.get(key).push(row.table);
  }
  const rankOf = (key) => (key === term ? 0 : key.startsWith(term) ? 1 : 2);
  const hits = rows.filter((row) => row.column.toLowerCase().includes(term)).map((row) => {
    const key = row.column.toLowerCase();
    return { column: row.column, table: row.table, type: row.data_type || '', actions: actionsOf(row.data_type), key, rank: rankOf(key), sameTables: tablesOf.get(key) };
  }).sort((a, b) => a.rank - b.rank || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) || (a.table < b.table ? -1 : a.table > b.table ? 1 : 0));
  return hits.map((hit, i) => ({ ...hit, first: i === 0 || hits[i - 1].key !== hit.key }));
}

export const groupRows = (values) => (Array.isArray(values) ? values : [])
  .filter((g) => g && g.value != null && String(g.value) !== '')
  .map((g) => ({ value: String(g.value), records: Number(g.records) || 0 }));

export const prefixOf = (table) => table.split('.').slice(0, -1).join('.');
export const COLLAPSED_HEAD = '<..>';
export function nameParts(table, column, collapsed) {
  return { head: collapsed ? COLLAPSED_HEAD : prefixOf(table), table: table.split('.').pop(), column };
}
export const dottedName = (table, column, collapsed) => {
  const { head, table: leaf } = nameParts(table, column, collapsed);
  return [prefixOf(table) && head, leaf, column].filter(Boolean).join('.');
};
