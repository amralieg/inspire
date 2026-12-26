import { snapshotGrants, checkSnapshotGrant, issueSnapshotGrant, quoteKey } from './walkSql.mjs';

export { snapshotGrants };

export function ownerCheck(sql) {
  let me = null;
  return async (securable) => {
    me ??= (await sql('SELECT current_user()')).rows[0]?.[0];
    const [type, key] = [securable.split(' ')[0], securable.split(' ').slice(1).join(' ')];
    const r = await sql(`DESCRIBE ${type} EXTENDED ${quoteKey(key)}`);
    return Boolean(me) && r.rows.some((row) => /^owner$/i.test(row[0]) && row[1] === me);
  };
}

export async function restoreGrants(snapshot, wanted, { exec, principal, isOwned }) {
  for (const w of wanted) {
    checkSnapshotGrant(snapshot, exec, w, principal);
    if (!(await isOwned(w.securable))) throw new Error(`restoreGrants refuses ${w.securable}: the walk identity does not own it`);
  }
  const done = [];
  for (const w of wanted) {
    const r = await issueSnapshotGrant(snapshot, exec, w, principal);
    done.push(`${r.state} ${w.privilege} ${w.securable}${r.error ? ' :: ' + r.error : ''}`);
  }
  return done;
}

export async function restoreOwned(snapshot, { exec, principal, isOwned }) {
  const owned = [], skipped = [];
  for (const s of snapshot) ((await isOwned(s.securable)) ? owned : skipped).push(s);
  const done = await restoreGrants(snapshot, owned, { exec, principal, isOwned });
  return [...done, ...skipped.map((s) => `skipped ${s.privilege} ${s.securable}: not owned`)];
}
