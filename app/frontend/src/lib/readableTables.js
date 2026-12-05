// RC7W-W1a-09: the tables the person cannot read are left out of every run before Review, so the launch never refuses the run for them.
// check(names) answers { ok: true } or { ok: false, unreadable: [every name it cannot read], error }; one call, never a bisection.
// A refusal that names no table is a check that failed, not a list of readable tables.
const lc = (s) => String(s).toLowerCase();

export async function splitReadable(names, check) {
  const r = await check([...names]);
  const named = new Set((r.unreadable || []).map(lc));
  if (!r.ok && !named.size) return { kept: [], left: [], error: `go/inspire could not check which tables you can read${r.error ? `: ${r.error}` : ''}.` };
  return { kept: names.filter((n) => !named.has(lc(n))), left: names.filter((n) => named.has(lc(n))), error: '' };
}

// The run planner input without the tables left out.
export function withoutTables(input, left) {
  const gone = new Set((left || []).map(lc));
  const keep = (list) => (Array.isArray(list) ? list.filter((t) => !gone.has(lc(t))) : list);
  const part = (d) => ({ ...d, ...(d.tables ? { tables: keep(d.tables) } : {}), ...(d.subdomains ? { subdomains: d.subdomains.map(part) } : {}) });
  return { ...input, domains: (input.domains || []).map(part), hubs: keep(input.hubs || []), tables: keep(input.tables || []),
    links: (input.links || []).filter((l) => !gone.has(lc(l.from)) && !gone.has(lc(l.to))) };
}

export const leftOutText = (n) => `${n} table${n === 1 ? '' : 's'} left out: you cannot read ${n === 1 ? 'it' : 'them'}`;
