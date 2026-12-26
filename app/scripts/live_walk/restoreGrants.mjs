import { snapshotGrants, restoreGrants, quoteSecurable } from './walkSql.mjs';

export { snapshotGrants, restoreGrants };

export function ownerCheck(sql) {
  let me = null;
  return async (securable) => {
    me ??= (await sql('SELECT current_user()')).rows[0]?.[0];
    const r = await sql(`DESCRIBE ${quoteSecurable(securable).replace(' ', ' EXTENDED ')}`);
    return Boolean(me) && r.rows.some((row) => /^owner$/i.test(row[0]) && row[1] === me);
  };
}

export async function restoreOwned(snapshot, { exec, principal, isOwned, missingOnly = false }) {
  const now = missingOnly ? await snapshotGrants(exec.sql, principal, [...new Set(snapshot.map((s) => s.securable))]) : [];
  const owned = [], skipped = [];
  for (const s of snapshot.filter((g) => !now.some((n) => n.privilege === g.privilege && n.securable === g.securable))) ((!isOwned || (await isOwned(s.securable))) ? owned : skipped).push(s);
  const done = await restoreGrants(snapshot, owned, { exec, principal, skipUnowned: true });
  return [...done, ...skipped.map((s) => `skipped ${s.privilege} ${s.securable}: not owned`)];
}
