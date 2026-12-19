// REQ-229: statements that take every read grant of the App SP away from the fixture tables. A grant on the catalog is inherited by the schema and tables, so it is revoked too (run 153197784746371: SHOW GRANTS still listed SELECT on the catalog and the dialog never opened).
export function revokeSteps(tables, sp) {
  const [cat, sch] = tables[0].split('.'); const q = '`' + sp + '`';
  return [...tables.map((t) => `REVOKE ALL PRIVILEGES ON TABLE ${t} FROM ${q}`), `REVOKE SELECT ON SCHEMA ${cat}.${sch} FROM ${q}`, `REVOKE SELECT ON CATALOG ${cat} FROM ${q}`];
}
export const restoreCatalogStep = (tables, sp) => `GRANT SELECT ON CATALOG ${tables[0].split('.')[0]} TO \`${sp}\``;
// REQ-229 (run 695750844302349): the walk principal has no MANAGE on the catalog, so its own REVOKE SELECT ON CATALOG failed with PERMISSION_DENIED and the inherited grant kept the tables readable. The submitting admin takes the catalog grant away before the walk and gives it back after it.
export const adminCatalogSteps = (tables, sp) => { const c = tables[0].split('.')[0]; return { before: `REVOKE SELECT ON CATALOG ${c} FROM \`${sp}\``, after: restoreCatalogStep(tables, sp) }; };
