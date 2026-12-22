// REQ-587 W7: the run planner. Pure and deterministic: the same input gives the same runs, no clock, no random, no I/O.
// Input: { domains: [{ name, tables?, subdomains?: [{ name, tables, signal?, signalText? }], signal?, signalText? }], hubs: [fqn],
//          links?: [{ from, to }], userUseCases?: [{ ref?, text, tables?, domain? }], runType?: 'Discover' | 'Match' }.
// Output (the plan state): { runType, runs, unmapped, mergeOffers, useCaseTotal }. toPlanObjects turns it into G2 plan objects (plan_version 1).
export const SOFT_RUN_TABLES = 25; // D587-1: about 25 core tables per run
export const SPLIT_ABOVE = 40; // split into subdomain runs only above about 40 core tables
export const PACK_MAX = 32; // subdomains share a run while the run stays within about 25 + a third
export const RECOMMENDED_RUNS = 3; // REQ-830: "Select recommended" ticks this many runs, best rank first
export const FIRST_ROWS = 12; // run rows shown before the list is expanded
export const HUB_DOMAINS = 3; // a table linked to tables of this many other domains is a shared hub
export const MERGE_BELOW = 8; // a domain under about 8 core tables is offered for merge

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const uniq = (list) => [...new Set(list)];
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const tableOf = (col) => String(col).split('.').slice(0, 3).join('.');

// One domain's parts, hubs taken out: [{ name, tables, signal, signalText }]; a domain without subdomains is one part named after itself.
function partsOf(domain, hubs) {
  const core = (list) => uniq((list || []).filter((t) => !hubs.has(t)));
  const subs = Array.isArray(domain.subdomains) ? domain.subdomains : [];
  if (!subs.length) return { subs: [], tables: core(domain.tables), parts: [] };
  const parts = subs.map((s) => ({ name: s.name, tables: core(s.tables), signal: s.signal, signalText: s.signalText || '' }));
  const total = parts.reduce((n, p) => n + p.tables.length, 0) || 1;
  // A subdomain without its own signal takes its table share of the domain's.
  for (const p of parts) if (!Number.isFinite(Number(p.signal))) p.signal = num(domain.signal) * (p.tables.length / total);
  return { subs, tables: uniq(parts.flatMap((p) => p.tables)), parts };
}

// Subdomains kept whole, strongest signal first, and packed into runs of about 25 tables. A single subdomain over the cap stays one run.
function packParts(parts) {
  const sorted = [...parts].sort((a, b) => num(b.signal) - num(a.signal) || String(a.name).localeCompare(String(b.name)));
  const groups = [];
  for (const p of sorted) {
    const cur = groups[groups.length - 1];
    if (cur && cur.tables + p.tables.length <= PACK_MAX) { cur.parts.push(p); cur.tables += p.tables.length; } else groups.push({ parts: [p], tables: p.tables.length });
  }
  return groups.map((g) => g.parts);
}

function runOf(domain, hubList, parts, tables, signal, signalText, subdomains) {
  const id = slug([domain.name, ...subdomains].join(' '));
  return { id, domain: domain.name, subdomains, coreTables: tables, contextTables: hubList.filter((h) => !tables.includes(h)), signal, signalText, selected: false, useCases: [], order: 0 };
}

// A part over the split size is cut into even chunks of at most SPLIT_ABOVE tables, each with its table share of the signal.
const chunkOf = (p) => {
  const n = Math.ceil(p.tables.length / SPLIT_ABOVE);
  if (n < 2) return [p];
  const size = Math.ceil(p.tables.length / n);
  return Array.from({ length: n }, (_, i) => ({ ...p, name: p.name ? `${p.name} (part ${i + 1} of ${n})` : `Part ${i + 1} of ${n}`, tables: p.tables.slice(i * size, (i + 1) * size), signal: num(p.signal) / n }));
};

function domainRuns(domain, hubList, hubs) {
  const { tables, parts: own } = partsOf(domain, hubs);
  const text = domain.signalText || '';
  const parts = own.length ? own : [{ name: '', tables, signal: domain.signal, signalText: text }];
  if (tables.length > SPLIT_ABOVE) {
    return packParts(parts.flatMap(chunkOf)).map((group) => runOf(domain, hubList, group, uniq(group.flatMap((p) => p.tables)),
      group.reduce((n, p) => n + num(p.signal), 0), group.map((p) => p.signalText).filter(Boolean).join(', ') || text, group.map((p) => p.name)));
  }
  const signal = Number.isFinite(Number(domain.signal)) ? Number(domain.signal) : parts.reduce((n, p) => n + num(p.signal), 0);
  return [runOf(domain, hubList, parts, tables, signal, text, own.map((p) => p.name))];
}

// Offer a merge for each domain under about 8 core tables; the target is the domain it links to most, else the strongest signal.
function offersOf(domains, hubs, links) {
  const owner = new Map();
  const sizes = domains.map((d) => {
    const { tables } = partsOf(d, hubs);
    tables.forEach((t) => owner.set(t, d.name));
    return { name: d.name, count: tables.length, signal: num(d.signal) || (d.subdomains || []).reduce((n, s) => n + num(s.signal), 0) };
  });
  const rank = (x, y) => y.signal - x.signal || x.name.localeCompare(y.name);
  const big = sizes.filter((d) => d.count >= MERGE_BELOW);
  const pool = big.length ? big : [...sizes].sort(rank).slice(0, 1); // targets are never themselves offered, so hints cannot form a cycle
  const names = new Set(pool.map((d) => d.name));
  return sizes.filter((d) => d.count < MERGE_BELOW && !names.has(d.name)).map((small) => {
    const tally = new Map();
    for (const l of links || []) {
      const a = owner.get(tableOf(l.from)); const b = owner.get(tableOf(l.to));
      const other = a === small.name ? b : b === small.name ? a : null;
      if (other && names.has(other)) tally.set(other, (tally.get(other) || 0) + 1);
    }
    const linked = [...tally.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0];
    const others = [...pool].sort(rank);
    return { domain: small.name, tableCount: small.count, into: linked ? linked[0] : others[0] ? others[0].name : '' };
  }).filter((o) => o.into);
}

// Business signal when the input has none: the links that tie a domain's tables to other domains. Shared hubs: tables linked into HUB_DOMAINS other domains.
function withSignals(domains, links, hubList) {
  const owner = new Map(domains.flatMap((d) => [...(d.tables || []), ...(d.subdomains || []).flatMap((s) => s.tables || [])].map((t) => [t, d.name])));
  const reach = new Map(); const degree = new Map();
  for (const l of links) {
    const [a, b] = [tableOf(l.from), tableOf(l.to)]; const [x, y] = [owner.get(a), owner.get(b)];
    if (!x || !y || x === y) continue;
    for (const [t, other] of [[a, y], [b, x]]) reach.set(t, (reach.get(t) || new Set()).add(other));
  }
  const hubs = uniq([...hubList, ...[...reach].filter(([, o]) => o.size >= HUB_DOMAINS).map(([t]) => t)]);
  const hubSet = new Set(hubs);
  for (const l of links) {
    const [a, b] = [tableOf(l.from), tableOf(l.to)];
    if (owner.get(a) === owner.get(b) || hubSet.has(a) || hubSet.has(b)) continue;
    for (const t of [a, b]) degree.set(owner.get(t), (degree.get(owner.get(t)) || 0) + 1);
  }
  return { hubs, domains: domains.map((d) => (d.signal == null ? { ...d, signal: degree.get(d.name) || 0 } : d)) };
}

const renumber = (runs) => runs.map((r, i) => ({ ...r, order: i + 1 }));

export function planRuns(input) {
  const { domains: given = [], hubs: givenHubs = [], links = [], userUseCases = [], runType = 'Discover', tables = [], phrases = [] } = input || {};
  const { domains, hubs: hubList } = withSignals(given, links, givenHubs);
  const hubs = new Set(hubList);
  const sorted = domains.flatMap((d) => domainRuns(d, hubList, hubs));
  const seen = new Map();
  let runs = renumber(sorted.map((r) => {
    const n = (seen.get(r.id) || 0) + 1;
    seen.set(r.id, n);
    return n > 1 ? { ...r, id: `${r.id}-${n}` } : r;
  }));
  const unmapped = [];
  const cases = userUseCases.map((u, i) => ({ ref: String(u.ref ?? `uc${i + 1}`), text: String(u.text || ''), tables: uniq(u.tables || []), domain: u.domain ? String(u.domain) : '', details: [] }));
  // REQ-766: a phrase of the typed input is a detail of the use case whose text holds it or whose tables name it; the others are listed as not used.
  const low = (v) => String(v).toLowerCase();
  const lowed = cases.map((u) => ({ u, text: low(u.text), tables: new Set(u.tables.map(low)) })); // REQ-806: lowered once, not once per phrase (600 use cases x 600 phrases)
  const joined = lowed.map((c) => c.text).join('\0'); // REQ-806: one pre-check per phrase on the joined texts; only a phrase that is found walks the use cases
  const anyTable = new Set(lowed.flatMap((c) => [...c.tables]));
  const notUsed = uniq(phrases).filter((p) => {
    const q = low(p);
    if (!q.includes('\0') && !joined.includes(q) && !anyTable.has(q)) return true;
    let hit = false;
    for (const c of lowed) if (c.text.includes(q) || c.tables.has(q)) { c.u.details.push(p); hit = true; }
    return !hit;
  });
  if (runType === 'Match') {
    const placed = runs.map(() => []);
    const owners = new Map(); // REQ-806: table -> the runs that hold it as a core table, so a use case counts its tables once instead of scanning every run
    runs.forEach((r, i) => new Set(r.coreTables).forEach((t) => owners.set(t, [...(owners.get(t) || []), i])));
    for (const u of cases) {
      let best = -1; let bestN = 0;
      const count = new Map();
      for (const t of u.tables) for (const i of owners.get(t) || []) count.set(i, (count.get(i) || 0) + 1);
      for (const [i, n] of count) if (n > bestN || (n === bestN && i < best)) { best = i; bestN = n; }
      if (best < 0 && u.domain) best = runs.findIndex((r) => r.domain.toLowerCase() === u.domain.toLowerCase());
      if (best < 0) unmapped.push(u); else placed[best].push(u);
    }
    runs = renumber(runs.map((r, i) => ({ ...r, useCases: placed[i], selected: true })).filter((r) => r.useCases.length));
  } else {
    runs = renumber([...runs].sort((a, b) => b.signal - a.signal || b.coreTables.length - a.coreTables.length || a.id.localeCompare(b.id)).map((r) => ({ ...r, selected: true }))); // REQ-830: ranked by value, every run is ticked by default
  }
  const inRuns = new Set(runs.flatMap((r) => [...r.coreTables, ...r.contextTables]));
  return { runType, runs, hubs: hubList, unmapped, notUsed, mergeOffers: offersOf(domains, hubs, links), useCaseTotal: cases.length, leftOut: uniq(tables).filter((t) => !inRuns.has(t)) };
}

// The user merges a small domain into another one: one input in, one input out (the planner is re-run on it).
export function mergeDomains(input, from, into) {
  const src = input.domains.find((d) => d.name === from);
  const dst = input.domains.find((d) => d.name === into);
  if (!src || !dst || src === dst) return input;
  const signal = num(src.signal) + num(dst.signal);
  // C47-CUJ-B-BUG-01: a subdomain name is two words (shared/run_plan.schema.json), a domain name one, so the merged domain never becomes
  // a subdomain by its own name. Its subdomains move over whole; its loose tables join the target's smallest subdomain (as moveTables does).
  const srcSubs = Array.isArray(src.subdomains) ? src.subdomains : [];
  const loose = uniq([...(src.tables || [])].filter((t) => !srcSubs.some((s) => (s.tables || []).includes(t))));
  const intoSubs = (subs) => {
    const out = [...subs, ...srcSubs.filter((s) => !subs.some((d) => d.name === s.name))]
      .map((s) => ({ ...s, tables: uniq([...(s.tables || []), ...(srcSubs.find((x) => x !== s && x.name === s.name)?.tables || [])]) }));
    if (!loose.length) return out;
    const home = out.reduce((a, s) => ((s.tables || []).length < (a.tables || []).length ? s : a), out[0]);
    return out.map((s) => (s === home ? { ...s, tables: uniq([...(s.tables || []), ...loose]) } : s));
  };
  const merged = Array.isArray(dst.subdomains) && dst.subdomains.length
    ? { ...dst, signal, subdomains: intoSubs(dst.subdomains) }
    : { ...dst, signal, tables: uniq([...(dst.tables || []), ...(src.tables || srcSubs.flatMap((s) => s.tables))]) };
  return { ...input, domains: input.domains.filter((d) => d !== src).map((d) => (d === dst ? merged : d)) };
}

export function reorderRuns(state, from, to) {
  const runs = [...state.runs];
  if (from === to || from < 0 || to < 0 || from >= runs.length || to >= runs.length) return state;
  const [moved] = runs.splice(from, 1);
  runs.splice(to, 0, moved);
  return { ...state, runs: renumber(runs) };
}

// P2/P3: a table leaves every run and the left out list, then lands in run `toId` (core tables) or, with no id, in the left out list.
export const moveTable = (state, table, toId) => ({
  ...state,
  runs: state.runs.map((r) => {
    const rest = r.coreTables.filter((t) => t !== table);
    return { ...r, coreTables: r.id === toId ? [...rest, table] : rest };
  }),
  leftOut: toId ? (state.leftOut || []).filter((t) => t !== table) : uniq([...(state.leftOut || []), table]),
});

export const toggleRun = (state, id) => ({ ...state, runs: state.runs.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)) });

// REQ-830: tick the first RECOMMENDED_RUNS runs of the list (the rank, as the person ordered it), untick the rest.
export const selectRecommended = (state) => ({ ...state, runs: state.runs.map((r, i) => ({ ...r, selected: i < RECOMMENDED_RUNS })) });

// C36-W1b-08: the rows to render; the rest are folded behind a count until expanded.
export const foldRuns = (runs, expanded) => (expanded ? { shown: runs, hidden: 0 } : { shown: runs.slice(0, FIRST_ROWS), hidden: Math.max(0, runs.length - FIRST_ROWS) });

export function footerText(state, runType) {
  const n = state.runs.length;
  if ((runType || state.runType) === 'Match') {
    const placed = state.runs.reduce((sum, r) => sum + r.useCases.length, 0);
    return `${plural(n, 'run')}, ${placed} of ${state.useCaseTotal} use cases placed`;
  }
  const sel = state.runs.filter((r) => r.selected).length;
  return `${sel} Runs now, ${n - sel} Waits`;
}

const planSubdomains = (r) => uniq(r.subdomains.map((s) => s.replace(/^Part (\d+) of \d+$/, `${String(r.domain).replace(/[^A-Za-z0-9&]/g, '')} Part$1`).replace(/ \(part \d+ of \d+\)$/, '')));

const planDomain = (d) => { const w = String(d ?? '').replace(/[^A-Za-z0-9&]/g, ''); return /^[A-Za-z]/.test(w) ? w : `D${w}`; };

// G2 plan objects (plan_version 1), one per run, in run order. The caller supplies the clock and the session.
export function toPlanObjects(state, { sessionId, runType, plannedAt }) {
  const type = runType || state.runType || 'Discover';
  const home = Math.max(0, state.runs.findIndex((r) => r.selected)); // RC7W-D2-02: an unplaced typed use case still goes to the agent, which says it has no supporting data
  return state.runs.map((r, i) => ({
    plan_version: 1,
    plan_id: `${sessionId}-${r.id}`,
    session_id: String(sessionId),
    run_type: type,
    order: i + 1,
    domain: planDomain(r.domain),
    ...(r.subdomains.length ? { subdomains: planSubdomains(r) } : {}), // REQ-C47-WALK-B2: the "(part n of m)" chunk label is for the screen; the schema wants the two word name
    core_tables: uniq(r.coreTables),
    context_tables: uniq(r.contextTables),
    ...(r.signalText ? { reason: r.signalText } : {}),
    ...(type === 'Match' ? { user_use_cases: [...r.useCases, ...(i === home ? state.unmapped || [] : [])].map((u) => ({ ref: u.ref, text: u.text, ...(u.tables.length ? { tables: u.tables } : {}), ...(u.details?.length ? { details: u.details } : {}) })) } : {}),
    planned_at: plannedAt,
  }));
}
