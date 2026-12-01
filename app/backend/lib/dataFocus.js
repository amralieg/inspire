// REQ-612: "Describe what to keep". One description of the rows a person wants becomes filters on the picked tables. The model only
// proposes; every value it names is checked against the values read from the column, so a value that is not in the column never
// leaves this file. The proposals are written by the App in the one table_filters shape (column, op in/=, values).
const { parseExactJson } = require('./exactJson');
const { replyContent } = require('./appFeedback');
const { tableParts } = require('./inspireImplement');

const TOP_VALUES = 40;
const MAX_SUGGESTIONS = 3;
const TEXT_TYPE = /^(STRING|VARCHAR|CHAR)/i;
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// The columns of a table with their comments (the one place the comment is read).
function commentedColumnsStatement(name) {
  const t = tableParts(name);
  return {
    sql: `SELECT column_name, data_type, comment FROM \`${t.catalog}\`.information_schema.columns `
      + 'WHERE table_schema = lower(:s) AND table_name = lower(:t) ORDER BY ordinal_position',
    parameters: [{ name: 's', value: t.schema, type: 'STRING' }, { name: 't', value: t.table, type: 'STRING' }],
  };
}

function focusMessages(description, tables) {
  const block = tables.map((t) => [`table: ${t.table}`, ...t.columns.map((c) => `  column ${c.name}${c.comment ? ` (${c.comment})` : ''}: ${c.values.map((v) => JSON.stringify(v)).join(', ')}`)].join('\n')).join('\n');
  const system = [
    'You turn one description of the rows a person wants to keep into row filters on their tables. Answer with one JSON object and nothing else:',
    '{"filters": [{"table": "full table name", "column": "column name", "values": ["value"], "maybe": ["value"], "why": "one line"}], "label": "short noun phrase"}',
    'Use only the tables and columns listed and only values copied exactly from the list of that column. Never invent a value.',
    'One filter per table at most, on the column whose values best match the words. Leave a table out when no column matches.',
    'values are the values you are sure the words mean; maybe lists other listed values the words could also mean (empty when the words are clear).',
    'label is the words that name the kept rows, as they would appear in a title (empty when the description names no group).',
  ].join('\n');
  return [{ role: 'system', content: system }, { role: 'user', content: `<description>\n${clip(description, 1000)}\n</description>\n\n<tables>\n${block}\n</tables>` }];
}

const sameValue = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
// The listed values that match, as they are written in the column; a value not in the column is dropped.
const foundIn = (wanted, listed) => [...new Set((Array.isArray(wanted) ? wanted : []).map((w) => listed.find((v) => sameValue(v, w))).filter((v) => v !== undefined))];

// reply: the model answer data; tables: [{ table, columns: [{ name, values }] }]. Returns { filters, label }.
function focusFrom(data, tables) {
  let got;
  try {
    got = parseExactJson(replyContent(data).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  } catch {
    return { filters: [], label: '' };
  }
  const list = got && Array.isArray(got.filters) ? got.filters : [];
  const seen = new Set();
  const filters = [];
  for (const f of list) {
    const table = tables.find((t) => f && sameValue(t.table, f.table));
    const column = table && table.columns.find((c) => sameValue(c.name, f.column));
    if (!column || seen.has(table.table)) continue;
    const values = foundIn(f.values, column.values);
    const maybe = foundIn(f.maybe, column.values).filter((v) => !values.includes(v));
    if (!values.length && !maybe.length) continue;
    seen.add(table.table);
    filters.push({
      table: table.table, column: column.name, op: values.length > 1 || maybe.length ? 'in' : '=', values, maybe, why: clip(f.why, 240),
      suggestions: column.values.filter((v) => !values.includes(v) && !maybe.includes(v)).slice(0, MAX_SUGGESTIONS),
    });
  }
  return { filters, label: filters.length ? clip(got.label, 80) : '' };
}

// readColumns(table) -> rows of { column_name, data_type, comment }; readValues(table, column) -> up to TOP_VALUES strings;
// ask(messages) -> { got: { data } } or { reason }. A description with no match gives no filters.
async function proposeFocus({ description, tables, readColumns, readValues, ask }) {
  const read = await Promise.all(tables.map(async (table) => {
    const text = (await readColumns(table)).filter((c) => TEXT_TYPE.test(String(c.data_type || '')));
    const columns = await Promise.all(text.map(async (c) => ({ name: String(c.column_name), comment: clip(c.comment, 160), values: (await readValues(table, c.column_name)).slice(0, TOP_VALUES) })));
    return { table, columns: columns.filter((c) => c.values.length) };
  }));
  const usable = read.filter((t) => t.columns.length);
  if (!usable.length) return { filters: [], label: '', tables: read.map((t) => t.table) };
  const asked = await ask(focusMessages(description, usable));
  if (!asked.got) return { filters: [], label: '', tables: read.map((t) => t.table), reason: asked.reason };
  return { ...focusFrom(asked.got.data, usable), tables: read.map((t) => t.table) };
}

module.exports = { commentedColumnsStatement, focusMessages, focusFrom, proposeFocus, TOP_VALUES };
