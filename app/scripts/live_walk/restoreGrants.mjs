import { GRANT_CHANNEL, isWalkExecutorSql } from './walkSql.mjs';

const SNAPSHOTS = new WeakMap();

const quote = (name) => '`' + String(name).replace(/`/g, '``') + '`';
const quoteKey = (key) => String(key).split('.').map(quote).join('.');
const PRIVILEGE = /^[A-Z][A-Z_ ]*$/;

export async function snapshotGrants(sql, principal, securables) {
  const out = [];
  for (const securable of securables) {
    const r = await sql(`SHOW GRANTS ${quote(principal)} ON ${securable}`);
    if (r.state !== 'SUCCEEDED') throw new Error(`SHOW GRANTS ${securable}: ${r.state} ${r.error}`);
    for (const [who, privilege, type, key] of r.rows) {
      if (who === principal && !out.some((s) => s.privilege === privilege && s.securable === `${type} ${key}`)) out.push(Object.freeze({ principal, privilege, securable: `${type} ${key}` }));
    }
  }
  Object.freeze(out);
  if (isWalkExecutorSql(sql)) SNAPSHOTS.set(out, sql);
  return out;
}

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
  const issue = exec[GRANT_CHANNEL];
  if (!SNAPSHOTS.has(snapshot) || SNAPSHOTS.get(snapshot) !== exec.sql) throw new Error('restoreGrants refuses a snapshot snapshotGrants did not take through this executor');
  const done = [];
  for (const w of wanted) {
    if (w.principal !== principal) throw new Error(`restoreGrants refuses principal ${w.principal}`);
    if (!snapshot.some((s) => s.principal === w.principal && s.privilege === w.privilege && s.securable === w.securable)) throw new Error(`restoreGrants refuses ${w.privilege} on ${w.securable}: not in the snapshot`);
    if (!PRIVILEGE.test(w.privilege)) throw new Error(`restoreGrants refuses privilege ${w.privilege}`);
    if (!(await isOwned(w.securable))) throw new Error(`restoreGrants refuses ${w.securable}: the walk identity does not own it`);
  }
  for (const w of wanted) {
    const [type, ...key] = w.securable.split(' ');
    const r = await issue(`GRANT ${w.privilege} ON ${type} ${quoteKey(key.join(' '))} TO ${quote(w.principal)}`);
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
