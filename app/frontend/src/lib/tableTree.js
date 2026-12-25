export function tableTree(tables) {
  const catalogs = new Map();
  for (const full of tables || []) {
    const [catalog, schema, ...rest] = String(full).split('.');
    const table = rest.join('.');
    if (!catalog || !schema || !table) continue;
    if (!catalogs.has(catalog)) catalogs.set(catalog, new Map());
    const schemas = catalogs.get(catalog);
    if (!schemas.has(schema)) schemas.set(schema, []);
    schemas.get(schema).push({ table, full });
  }
  const byName = (a, b) => a.localeCompare(b);
  return [...catalogs.keys()].sort(byName).map((catalog) => {
    const schemas = catalogs.get(catalog);
    return {
      catalog,
      count: [...schemas.values()].reduce((n, list) => n + list.length, 0),
      schemas: [...schemas.keys()].sort(byName).map((schema) => ({
        schema,
        tables: schemas.get(schema).sort((a, b) => byName(a.table, b.table)),
      })),
    };
  });
}
