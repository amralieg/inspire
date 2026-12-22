// d2 (REQ-587 W4, REQ-589): the pure logic of the classification tree step. The classifier answer (POST /api/inspire/scope/classify) is
// never changed; the user's choices are an overrides map { fqn: boolean } holding only the nodes whose state the user changed.
// A node is in only when it and every parent above it is in. Totals count tables. The export is the G2 plan "exclusions" shape.

const CANNOT_READ = 'You cannot read this catalog'; // the classifier's reason for a catalog the person cannot read (0 tables, nothing to switch in)
const isOverride = (overrides, fqn) => Object.prototype.hasOwnProperty.call(overrides || {}, fqn);

function pathTo(nodes, fqn, trail = []) {
  for (const n of nodes || []) {
    if (n.fqn === fqn) return [...trail, n];
    const hit = pathTo(n.children, fqn, [...trail, n]);
    if (hit) return hit;
  }
  return null;
}

// Own state: the user's override, else the classifier's. A node the classifier only left out because its parent was (inherited)
// follows its parent until the user touches it.
function walk(nodes, overrides, parentIn, fn) {
  return (nodes || []).map((n) => {
    const overridden = isOverride(overrides, n.fqn);
    const own = overridden ? Boolean(overrides[n.fqn]) : (n.inherited ? true : n.in);
    const eff = own && parentIn;
    let reason = n.reason;
    if (overridden) reason = own ? 'Switched in by you' : 'Switched out by you';
    else if (own && !parentIn) reason = n.level === 'table' ? 'Schema left out' : 'Parent left out';
    else if (eff && !n.in && n.inherited) reason = 'Switched in by you'; // its parent was switched in
    const out = { ...n, in: eff, reason, overridden, children: [], unreadable: n.level === 'catalog' && n.reason === CANNOT_READ };
    out.children = walk(n.children, overrides, eff, fn);
    if (eff && out.children.length) { // partial: some of this node's tables are out
      const kept = (l) => l.reduce((sum, c) => sum + (c.children.length ? kept(c.children) : (c.in ? (c.level === 'table' ? 1 : Number(c.tables) || 0) : 0)), 0);
      const k = kept(out.children);
      if (k < (Number(n.tables) || 0)) out.partial = `${k} of ${n.tables} tables`;
    }
    if (fn) fn(out);
    return out;
  });
}

export function evaluateTree(result, overrides = {}) {
  const nodes = walk(result?.catalogs, overrides, true, null);
  const totals = { in: 0, out: 0, overrides: 0 };
  const warnings = [];
  const visit = (list) => list.forEach((n) => {
    const count = n.level === 'table' ? 1 : (n.children.length ? 0 : Number(n.tables) || 0); // a node listed without its tables counts its total
    if (n.in) totals.in += count; else totals.out += count;
    visit(n.children);
  });
  visit(nodes);
  const known = new Set();
  const collect = (list) => list.forEach((n) => { known.add(n.fqn); collect(n.children); });
  collect(nodes);
  totals.overrides = Object.keys(overrides || {}).filter((k) => known.has(k)).length;
  const kept = (list) => list.reduce((sum, n) => sum + (n.children.length ? kept(n.children) : (n.in ? (n.level === 'table' ? 1 : Number(n.tables) || 0) : 0)), 0);
  nodes.forEach((c) => {
    if (c.kind === 'business' && c.env !== 'dev' && !c.unreadable && kept([c]) === 0) {
      warnings.push({ fqn: c.fqn, text: `Catalog ${c.name} is a business catalog with 0 tables left in. Switch a table in, or leave the catalog out on purpose.` });
    }
  });
  return { nodes, totals, warnings };
}

// Next needs the same minimum as Links: two tables left in.
export const classifyReady = (totals) => totals.in >= 2;

export function totalsLine(totals) {
  return `${totals.in} in, ${totals.out} out, ${totals.overrides} changed by you`;
}

// Set one node in or out. Including a node includes every parent above it; excluding it leaves its children as they are (they go out with it).
export function setNode(result, overrides, fqn, inn) {
  const trail = pathTo(result?.catalogs, fqn);
  if (!trail) return { ...(overrides || {}) };
  const next = { ...(overrides || {}) };
  const put = (n, value, parentIn) => {
    // an override equal to the classifier state is dropped, unless the node only follows an excluded-by-parent state and would change
    const follows = n.inherited && !(n.in);
    // a node still waiting for its follow-up answer has only a placeholder state: the person's choice stays explicit so the answer cannot flip it
    const sameAsClassifier = !trail.some((x) => x.pending) && value === n.in && !(follows && parentIn === true && value === false);
    if (sameAsClassifier) delete next[n.fqn]; else next[n.fqn] = value;
  };
  if (inn) {
    let parentIn = true;
    trail.forEach((n) => {
      put(n, true, parentIn);
      parentIn = true;
    });
    // REQ-638: a sibling that was out before the move stays out (it only followed the parent back In)
    const was = new Map();
    walk(result?.catalogs, overrides, true, (n) => was.set(n.fqn, n.in));
    const sibs = trail.flatMap((n, i) => ((i ? trail[i - 1].children : result.catalogs) || []).filter((s) => s !== n));
    const now = new Map();
    walk(result?.catalogs, next, true, (n) => now.set(n.fqn, n.in));
    sibs.forEach((s) => { if (was.get(s.fqn) === false && now.get(s.fqn)) next[s.fqn] = false; });
    // REQ-649: a node Stop left out ("not sorted, left out") has every node under it left out too; including it includes them all
    const under = (n) => (n.children || []).forEach((c) => { if (c.reason === 'not sorted, left out' && !isOverride(next, c.fqn)) next[c.fqn] = true; under(c); });
    under(trail[trail.length - 1]);
  } else {
    const idx = trail.length - 1;
    const parent = trail[idx - 1];
    const parentIn = parent ? evaluateOne(result, next, parent.fqn) : true;
    put(trail[idx], false, parentIn);
  }
  return next;
}

function evaluateOne(result, overrides, fqn) {
  let found = false;
  walk(result?.catalogs, overrides, true, (n) => { if (n.fqn === fqn) found = n.in; });
  return found;
}

// The G2 exclusions: the topmost excluded nodes only. A node the user switched out is flagged overridden_by_user.
export function exportExclusions(result, overrides = {}) {
  const out = [];
  const go = (list) => list.forEach((n) => {
    if (n.in) { go(n.children); return; }
    const entry = { node: n.fqn, level: n.level, reason: n.reason };
    if (n.overridden) entry.overridden_by_user = true;
    out.push(entry);
  });
  go(evaluateTree(result, overrides).nodes);
  return out;
}

// A partial answer is finished by follow-up calls: the topmost nodes still "not classified yet" are asked again (as picks), and each answer
// replaces those nodes by fqn. Nothing else in the tree, and no override, changes.
export function pendingTops(result) {
  const out = [];
  const go = (list) => (list || []).forEach((n) => { if (n.pending) out.push(n.fqn); else go(n.children); });
  go(result?.catalogs);
  return out;
}

// A follow-up that sorted nothing is asked again with half the batch (a call cut at the request budget is all wasted); null at the floor, then the rest is settled.
export const smallerBatch = (size) => (size > 25 ? Math.max(25, Math.ceil(size / 2)) : null);

export function mergeRest(result, rest) {
  const fresh = new Map();
  const index = (list) => (list || []).forEach((n) => { fresh.set(n.fqn, n); index(n.children); });
  index(rest?.catalogs);
  const swap = (list) => (list || []).map((n) => (n.pending && fresh.has(n.fqn) ? fresh.get(n.fqn) : { ...n, children: swap(n.children) }));
  const merged = { ...result, catalogs: swap(result?.catalogs) };
  const left = pendingTops(merged).length > 0;
  if (!left) { merged.partial = false; delete merged.partial_note; } else if (rest?.partial_note) merged.partial_note = rest.partial_note;
  return merged;
}

// REQ-785: "Stop and let me choose" settles the nodes not sorted yet. Over 100 tables in the scope they are Excluded ("not sorted, left out"), else kept ("not sorted, kept").
export function stopPending(result, chosen = false) {
  const big = !chosen && (result?.catalogs || []).reduce((n, c) => n + (Number(c.tables) || 0), 0) > 100;
  const settle = (n) => { Object.assign(n, { in: !big, reason: big ? 'not sorted, left out' : 'not sorted, kept' }); delete n.pending; (n.children || []).forEach(settle); };
  const go = (list) => (list || []).map((n) => { if (!n.pending) return { ...n, children: go(n.children) }; const c = structuredClone(n); settle(c); return c; });
  const out = { ...result, partial: false, catalogs: go(result?.catalogs) };
  delete out.partial_note;
  return out;
}

export function listedName(node, listed) {
  const parts = String(node.fqn || '').split('.');
  if (node.level !== 'table' || parts.length < 3 || listed.has(parts.slice(0, -1).join('.'))) return node.name;
  return `${parts[parts.length - 2]}.${node.name}`;
}
