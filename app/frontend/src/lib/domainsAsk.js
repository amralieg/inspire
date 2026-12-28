import { DOMAIN_RULES } from '../../../shared/domainRules.mjs';
// One chunk of the Domains proposal. REQ-640: a failed chunk is asked again in halves, down to 1 table, which is asked once more; never silently skipped.
// RC7W-W7-06: a server that stopped at its time budget names the tables it did not place; those are asked again, or in halves when it placed none.
export async function askDomains(post, route, body) {
  const halves = async () => {
    if (body.tables.length < 2) {
      try { return await post(route, body); } catch (e) { if (e && typeof e === 'object') e.retried = true; throw e; }
    }
    const mid = Math.ceil(body.tables.length / 2);
    const a = await askDomains(post, route, { ...body, tables: body.tables.slice(0, mid) });
    const b = await askDomains(post, route, { ...body, tables: body.tables.slice(mid) });
    return { domains: [...(a.domains || []), ...(b.domains || [])] };
  };
  let got;
  got = await post(route, body).catch(() => ({ domains: [], partial: false, failed: true }));
  if (got.failed) return { domains: [] };
  if (!got.partial) return got;
  const left = new Set(got.remaining || []);
  if (left.size >= body.tables.length) return halves();
  const rest = await askDomains(post, route, { ...body, tables: body.tables.filter((t) => left.has(t.name)) });
  return { domains: [...(got.domains || []), ...(rest.domains || [])] };
}

// Joins of chunk answers (linear: Sets and Maps, same results and order as the pairwise scans they replace).
const smallest = (subs) => subs.reduce((best, s) => (!best || s.tables.length < best.tables.length ? s : best), null);
export const dropEmpty = (subs) => subs.filter((s) => s.tables.length);
// Names that differ only in case or a plural s (Plant Site, Plant Sites) are one name.
const nameKey = (n) => String(n).trim().toLowerCase().replace(/ies$/, 'y').replace(/([^s])s$/, '$1');
const sameName = (a, b) => nameKey(a) === nameKey(b);
// One batch's answer folded into the domains found so far: same domain name and same subdomain name join their tables.
export const joinBy = (list, add, merge) => {
  const out = [...list];
  const at = new Map(out.map((y, i) => [nameKey(y.name), i]));
  for (const x of add) {
    const k = nameKey(x.name);
    if (at.has(k)) out[at.get(k)] = merge(out[at.get(k)], x); else { at.set(k, out.length); out.push(x); }
  }
  return out;
};
// each table once; the name set of a result is handed to the next join over it (moved, so a reused array rebuilds its own), so a chunk costs its own tables, not all found so far
const seenOf = new WeakMap();
const union = (a = [], b = []) => {
  const seen = seenOf.get(a) || new Set(a.map((x) => x?.name ?? x));
  seenOf.delete(a);
  const fresh = b.filter((t) => !seen.has(t?.name ?? t));
  fresh.forEach((t) => seen.add(t?.name ?? t));
  const out = [...a, ...fresh];
  seenOf.set(out, seen);
  return out;
};
export const joinDomains = (found, more) => joinBy(found, more, (a, b) => ({ ...a, tables: union(a.tables, b.tables),
  subdomains: joinBy(a.subdomains || [], b.subdomains || [], (s, t) => ({ ...s, tables: union(s.tables, t.tables) })) }));

export function moveTables(domains, from, to, names) {
  const moving = new Set(names);
  return domains.map((d) => {
    if (d.name === from) return { ...d, tables: d.tables.filter((t) => !moving.has(t)), subdomains: dropEmpty(d.subdomains.map((s) => ({ ...s, tables: s.tables.filter((t) => !moving.has(t)) }))) };
    if (d.name !== to) return d;
    const tables = union(d.tables, names);
    const taken = tables.slice(d.tables.length);
    const home = smallest(d.subdomains);
    return { ...d, tables, subdomains: home ? d.subdomains.map((s) => (s === home ? { ...s, tables: [...s.tables, ...taken] } : s)) : d.subdomains };
  });
}

export function closestOf(domain, domains) {
  const others = domains.filter((d) => d.name !== domain.name);
  return (others.find((d) => d.name === domain.closest) || others.reduce((best, d) => (!best || d.tables.length > best.tables.length ? d : best), null))?.name || '';
}

export function mergeDomain(domains, name, into) {
  const small = domains.find((d) => d.name === name);
  if (!small || !domains.some((d) => d.name === into)) return domains;
  return moveTables(domains, name, into, small.tables).filter((d) => d.name !== name);
}

// The dedupe/merge pass: names that differ only in case join, then the smallest domains fold into their closest until the limit holds.
export function mergeDuplicates(found) {
  let out = joinBy([], found, (x, d) => joinDomains([x], [{ ...d, name: x.name }])[0]);
  while (out.length > DOMAIN_RULES.domain_count.max) {
    const small = out.reduce((best, d) => (!best || d.tables.length < best.tables.length ? d : best), null);
    out = mergeDomain(out, small.name, closestOf(small, out));
  }
  return out;
}

// The first chunk is asked alone (its domain names seed the keep list), the rest run in a pool of at most `limit` requests. A failed chunk is skipped.
// onAnswer(found, done, skipped) returning false stops the pool.
export async function proposeChunks({ tables, size, ask, keepOf, onAnswer, limit = 6 }) {
  const total = Math.ceil(tables.length / size);
  const r = { found: [], skipped: 0, returned: 0, failure: null };
  let next = 0;
  let done = 0;
  let live = true;
  const one = async (i) => {
    const keep = keepOf(r.found);
    try {
      const args = { tables: tables.slice(i * size, (i + 1) * size), ...(keep.length ? { domains: keep } : {}) };
      const got = await ask(args).catch((e) => (e?.retried ? Promise.reject(e) : ask(args)));
      r.returned += (got.domains || []).length;
      r.found = joinDomains(r.found, got.domains || []);
    } catch (err) { r.skipped += 1; r.failure = err; }
    done += 1;
    if (onAnswer(r.found, done, r.skipped) === false) live = false;
  };
  const worker = async () => { while (live && next < total) await one(next++); };
  if (total) await one(next++);
  await Promise.all(Array.from({ length: Math.max(0, Math.min(limit, total - 1)) }, worker));
  return r;
}
