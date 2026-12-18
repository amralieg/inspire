// REQ-479 walk checks, pure (no browser, no network) so a node test can prove them.
// A permission message: what a person must never read on Build when the person holds the grant right.
export const PERMISSION_RE = /PERMISSION_DENIED|Permission Required|permission denied|cannot share|could not share|Inspire cannot|GRANT MANAGE|GRANT SELECT|does not have (?:the )?(?:MANAGE|SELECT)/gi;
export function permissionMessages(text) {
  return [...new Set(String(text || '').match(PERMISSION_RE) || [])];
}
// A recipient named more than once: an email address that occurs twice inside one sentence about sharing/granting.
export function namedTwice(text) {
  const out = [];
  for (const sentence of String(text || '').split(/(?<=[.!?\n])\s+/)) {
    if (!/send|share|grant/i.test(sentence)) continue;
    const seen = {};
    for (const m of sentence.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) seen[m] = (seen[m] || 0) + 1;
    for (const [k, v] of Object.entries(seen)) if (v > 1) out.push(k);
  }
  return [...new Set(out)];
}
// REQ-479: the body of POST /api/run for a Discover run. The notebook reads its widgets by name ("01_uc_metadata" holds the tables, "02_inspire_database"
// the database); the database and warehouse are read from the body's top level, not from params. Legacy keys (catalogs, tables) leave UC Metadata empty.
export function discoveryRunBody({ business, db, wh, tables, out }) {
  return {
    inspire_database: db,
    warehouse_id: wh,
    params: { '00_business_name': business, '01_uc_metadata': tables.join(','), '02_inspire_database': db, '15_operation': 'Discover Use Cases', '11_generation_path': out },
  };
}
