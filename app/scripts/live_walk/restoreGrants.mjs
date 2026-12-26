import { snapshotGrants, restoreGrants, quoteKey } from './walkSql.mjs';

export { snapshotGrants, restoreGrants };

export function ownerCheck(sql) {
  let me = null;
  return async (securable) => {
    me ??= (await sql('SELECT current_user()')).rows[0]?.[0];
    const [type, key] = [securable.split(' ')[0], securable.split(' ').slice(1).join(' ')];
    const r = await sql(`DESCRIBE ${type} EXTENDED ${quoteKey(key)}`);
    return Boolean(me) && r.rows.some((row) => /^owner$/i.test(row[0]) && row[1] === me);
  };
}

export async function restoreOwned(snapshot, { exec, principal, isOwned }) {
  const owned = [], skipped = [];
  for (const s of snapshot) ((!isOwned || (await isOwned(s.securable))) ? owned : skipped).push(s);
  const done = await restoreGrants(snapshot, owned, { exec, principal, skipUnowned: true });
  return [...done, ...skipped.map((s) => `skipped ${s.privilege} ${s.securable}: not owned`)];
}
