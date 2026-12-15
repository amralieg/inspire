// Pure helper: group "catalog.schema.table" names into the tree nodes the Data step must expand, in first-seen order.
// journey.mjs used to expand only the schema of the first table, so a second schema's table was never found (walkwiz10 W03_data).
export function treeNodes(tables) {
  const cats = [], schemas = [];
  for (const t of tables) {
    const [cat, sch] = String(t).split('.');
    if (!cat || !sch) continue;
    if (!cats.includes(cat)) cats.push(cat);
    if (!schemas.some((s) => s.cat === cat && s.sch === sch)) schemas.push({ cat, sch });
  }
  return { cats, schemas };
}
