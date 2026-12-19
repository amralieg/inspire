// REQ-597: the verdict on what the Permission Required dialog shows, kept pure so it is unit-tested. An empty heading or empty SQL
// block means the Advanced section was read while collapsed (innerText of a closed <details> is ""), which is a walker fault, not a pass.
export function dialogFailures({ heads, groups, sql }) {
  const f = [];
  const named = heads.filter((h) => h.trim());
  if (!named.length) f.push('no grant heading ("For <App>") under Advanced, or Advanced was read while collapsed');
  if (named.some((h) => /[0-9a-f]{8}-[0-9a-f]{4}-/.test(h))) f.push(`a heading shows a bare id: ${named.join(' | ')}`);
  if (!groups.length) f.push('no schema groups under the grant heading');
  for (const g of groups) if (!/^[^:]+: [A-Z ,]+$/.test(g.line)) f.push(`group line is not "<schema>: <privileges>": ${g.line}`);
  if (!sql.some((s) => /GRANT /.test(s))) f.push('the SQL (GRANT ...) is not shown unchanged under the groups');
  const catalogLines = (sql.join('\n').match(/GRANT USE CATALOG/g) || []).length;
  if (groups.length > Math.max(1, catalogLines) * 50) f.push('groups are not bounded');
  return f;
}
