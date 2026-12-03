// RC7W-W1a-09: the tables the person cannot read are left out of every run before Review, so the launch never refuses the run for them.
// check(names) answers { ok: true } or { ok: false, unreadable: [names the refusal lists], hidden: count of unreadable tables it only counts }.
const lc = (s) => String(s).toLowerCase();

export async function splitReadable(names, check) {
  const left = [];
  const walk = async (list) => {
    if (!list.length) return [];
    const r = await check(list);
    if (r.ok) return list;
    const named = new Set((r.unreadable || []).map(lc));
    if (named.size) {
      left.push(...list.filter((n) => named.has(lc(n))));
      return walk(list.filter((n) => !named.has(lc(n))));
    }
    if (!(r.hidden > 0)) return list; // a refusal that is not about reading is the launch's to report
    if (list.length === 1) { left.push(...list); return []; }
    const half = Math.ceil(list.length / 2);
    const [a, b] = await Promise.all([walk(list.slice(0, half)), walk(list.slice(half))]);
    return [...a, ...b];
  };
  const kept = await walk([...names]);
  return { kept, left };
}

// The run planner input without the left-out tables.
export function withoutTables(input, left) {
  const gone = new Set((left || []).map(lc));
  const keep = (list) => (Array.isArray(list) ? list.filter((t) => !gone.has(lc(t))) : list);
  const part = (d) => ({ ...d, ...(d.tables ? { tables: keep(d.tables) } : {}), ...(d.subdomains ? { subdomains: d.subdomains.map(part) } : {}) });
  return { ...input, domains: (input.domains || []).map(part), hubs: keep(input.hubs || []), tables: keep(input.tables || []),
    links: (input.links || []).filter((l) => !gone.has(lc(l.from)) && !gone.has(lc(l.to))) };
}

export const leftOutText = (n) => `${n} table${n === 1 ? '' : 's'} left out: you cannot read ${n === 1 ? 'it' : 'them'}`;
