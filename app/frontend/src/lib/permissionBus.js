// One channel from every failed request to the App-level Permission Required dialog.
// A raise with no subscriber is kept and replayed to the first subscriber, so a grant that fails before the host mounts is not lost.
// A grant list (its GRANT statements, sorted) opens the dialog once per session: a re-check, a poll or a reload that returns the same grants
// merges into the open dialog or stays closed. A new grant opens it. An explicit action (explicit: true) always opens.
// Every GRANT statement the dialog has shown this session: a raise opens the dialog only for a statement it has not shown yet.
// The memory lives in sessionStorage when the browser has it, so a reload or a new page load in the same tab does not reopen a list the
// person already saw. Without storage (tests, private modes that refuse it) it falls back to this module's memory.
const SHOWN_KEY = 'inspire.permissionStatementsShown';
const memory = new Set();
let pending = null;

function storageOrNull() {
  try { return globalThis.sessionStorage || null; } catch { return null; }
}

function isShown(statement) {
  if (memory.has(statement)) return true;
  const storage = storageOrNull();
  if (!storage) return false;
  try {
    const saved = JSON.parse(storage.getItem(SHOWN_KEY) || '[]');
    return Array.isArray(saved) && saved.includes(statement);
  } catch { return false; }
}

function markShown(statements) {
  statements.forEach((s) => memory.add(s));
  const storage = storageOrNull();
  if (!storage) return;
  try {
    const saved = new Set(JSON.parse(storage.getItem(SHOWN_KEY) || '[]'));
    statements.forEach((s) => saved.add(s));
    storage.setItem(SHOWN_KEY, JSON.stringify([...saved]));
  } catch { /* storage refused: the in-module memory still holds */ }
}

// The identity of a grant list is its content, so the same grants in another order, or as a new object, are the same list.
export function grantListKey(permissions) {
  if (!Array.isArray(permissions) || !permissions.length) return '';
  return JSON.stringify(permissions.map((p) => JSON.stringify([...(p?.statements || [])].sort())).sort());
}

// REQ-216, REQ-131: an optional grant (the App reads Delta until an admin runs it) stays in the dialog with its Copy button, labelled optional.
// It never gates a build: the submit does not depend on the dialog being open or closed.
export function grantAsk(p) {
  if (p?.optional) return 'Optional: pages load faster once your admin runs this.';
  return p?.principal ? `For ${p.principal_name || p.principal}` : 'For your admin';
}

// RC5-SEC-01: GRANT statements grouped by schema for display: the catalog and schema grants once, then one line per table. The SQL is unchanged.
export function groupGrants(statements) {
  const groups = new Map();
  const slot = (schema) => groups.get(schema) || groups.set(schema, { schema, level: [], tables: [] }).get(schema);
  const add = (list, v) => { if (!list.includes(v)) list.push(v); };
  const catalogs = [];
  for (const sql of statements || []) {
    const m = /^GRANT ([A-Z ]+?) ON (CATALOG|SCHEMA|TABLE) ((?:`[^`]+`\.?)+) TO /.exec(String(sql).trim());
    if (!m) continue;
    const parts = m[3].split('`').filter((x) => x && x !== '.');
    if (m[2] === 'CATALOG') catalogs.push([parts[0], m[1]]);
    else if (m[2] === 'SCHEMA') add(slot(parts.join('.')).level, m[1]);
    else {
      const rows = slot(parts.slice(0, 2).join('.')).tables;
      add((rows.find((r) => r.name === parts[2]) || rows[rows.push({ name: parts[2], privileges: [] }) - 1]).privileges, m[1]);
    }
  }
  for (const [catalog, privilege] of catalogs) {
    const own = [...groups.values()].filter((g) => g.schema.startsWith(`${catalog}.`));
    for (const g of own.length ? own : [slot(catalog)]) g.level.unshift(privilege);
  }
  return [...groups.values()];
}

// REQ-300: Copy carries only the GRANT statements, each ending with a semicolon, across every grantee. A reason or a non-grant step never
// goes into the copy.
// AUTO-4: the folder Share and CLI steps copy on their own (Copy steps), never with the GRANT statements.
export function copyStepsText(permissions) {
  return (permissions || []).flatMap((p) => p?.steps || []).join('\n');
}

export function coarseGrants(statements) {
  const table = /^GRANT SELECT ON TABLE ((?:`[^`]+`\.){2}`[^`]+`) TO (.+)$/;
  const bySchema = new Map();
  for (const sql of statements || []) {
    const m = table.exec(String(sql).trim().replace(/;$/, ''));
    if (!m) continue;
    const key = `${m[1].slice(0, m[1].lastIndexOf('.'))}|${m[2]}`;
    bySchema.set(key, (bySchema.get(key) || 0) + 1);
  }
  const done = new Set();
  const out = [];
  for (const sql of statements || []) {
    const m = table.exec(String(sql).trim().replace(/;$/, ''));
    const key = m && `${m[1].slice(0, m[1].lastIndexOf('.'))}|${m[2]}`;
    if (!m || bySchema.get(key) < 2) { out.push(sql); continue; }
    if (done.has(key)) continue;
    done.add(key);
    out.push(`GRANT SELECT ON SCHEMA ${m[1].slice(0, m[1].lastIndexOf('.'))} TO ${m[2]}`);
  }
  return out;
}

export function copyText(permissions) {
  return (permissions || []).flatMap((p) => (p?.statements || []).map((s) => (String(s).endsWith(';') ? s : `${s};`))).join('\n');
}

// RC6-B-10: the missing grant of one catalog is its own statements only, never the statements of the other partial catalogs.
// The shared why and principal of the list stay. A catalog whose statements are not in the list gets none: never every other catalog's (c23).
export function grantOfCatalog(permissions, catalog) {
  const own = new Set(catalog?.partial?.missing || []);
  if (!own.size) return permissions;
  const keep = (permissions || []).map((p) => ({ ...p, statements: (p?.statements || []).filter((s) => own.has(s)) })).filter((p) => p.statements.length);
  return keep;
}

// One host shows the dialog. A host mounted later takes over, so two mounted hosts never stack two dialogs for one raise.
let activeHost = null;
export function subscribePermissions(fn) {
  activeHost = fn;
  if (pending) {
    const { permissions, extra } = pending;
    pending = null;
    fn(permissions, extra);
  }
  return () => { if (activeHost === fn) activeHost = null; };
}

// REQ-239: an optional entry with no GRANT statement is still a grant. It is keyed by its identity (its id, or principal + securable +
// privilege + why), so the once-per-list memory remembers it the same way it remembers a statement.
function entryKey(p) {
  if (p?.id != null && p.id !== '') return `entry:id:${p.id}`;
  return `entry:${JSON.stringify([p?.principal ?? '', p?.securable ?? '', p?.privilege ?? '', p?.why ?? ''])}`;
}

function grantKeys(permissions) {
  return permissions.flatMap((p) => (p?.statements?.length ? p.statements : [entryKey(p)]));
}

export function deniedPermissions(status, message, permissions) {
  if (Array.isArray(permissions) && permissions.length) return permissions;
  if (status !== 403 || !String(message || '').trim()) return permissions;
  return [{ why: String(message).trim(), statements: [] }];
}

export function raisePermissions(permissions, extra = {}, { explicit = false } = {}) {
  if (!Array.isArray(permissions) || !permissions.length) return;
  const keys = grantKeys(permissions);
  const seen = keys.length > 0 && keys.every(isShown);
  markShown(keys);
  if (seen && !explicit) {
    // The same grants again: never reopen. An open dialog for them takes this raise's extras (Try again, Start) through a quiet notice.
    if (activeHost) activeHost(permissions, extra, { quiet: true });
    return;
  }
  if (!activeHost) {
    pending = { permissions, extra };
    return;
  }
  activeHost(permissions, extra);
}
