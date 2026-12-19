// SQL steps of the walk300_408 hook (REQ-1229). Access can come from the table, the schema or the catalog (SHOW GRANTS reports inherited rows), so all three levels are revoked and restored.
export function revokeSteps(tables, sp) {
  const [cat, sch] = tables[0].split('.'); const q = '`' + sp + '`';
  return [...tables.map((t) => `REVOKE ALL PRIVILEGES ON TABLE ${t} FROM ${q}`),
    `REVOKE SELECT ON SCHEMA ${cat}.${sch} FROM ${q}`, `REVOKE SELECT ON CATALOG ${cat} FROM ${q}`];
}
export function regrantSteps(tables, sp) {
  const [cat, sch] = tables[0].split('.'); const q = '`' + sp + '`';
  return [`GRANT USE SCHEMA, SELECT ON SCHEMA ${cat}.${sch} TO ${q}`, `GRANT SELECT ON CATALOG ${cat} TO ${q}`];
}
