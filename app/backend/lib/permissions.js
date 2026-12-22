const { IMPLEMENT_READ_NEEDS, IMPLEMENT_SOURCE_NEEDS } = require('./implementNeeds');

// AUTO-4: `steps` are the commands and Share steps an admin copies on their own (Copy steps); `instructions` are plain notes, shown once.
// SEC-01 (W3): every dialog payload passes here and keeps its statements as given: read grants stay table-level, never widened to the schema
// or catalog (this reverses REQ-408). `wholeCatalogs` and `exact` are kept as accepted, ignored options for existing callers.
const TO_GRANTEE = /\bTO\s+(`[^`]*`|\S+)\s*;?\s*$/i;
const granteeOf = (statement) => String((TO_GRANTEE.exec(statement) || [])[1] || '').replace(/`/g, '').trim();

function permissionRequired({ statements, instructions, steps, principal = '', name = '', why = '', wholeCatalogs = [], exact = false } = {}) {
  const named = [...new Set((Array.isArray(statements) ? statements : []).map((s) => String(s || '').trim()).filter(Boolean))];
  const grantees = [...new Set(named.map(granteeOf).filter(Boolean))];
  const given = String(principal || '').trim();
  const who = !grantees.length || grantees.some((g) => g.toLowerCase() === given.toLowerCase()) ? given : '';
  const list = named.filter((s) => !who || !granteeOf(s) || granteeOf(s).toLowerCase() === who.toLowerCase());
  const lines = [...new Set((Array.isArray(instructions) ? instructions : []).map((s) => String(s || '').trim()).filter(Boolean))];
  const copy = [...new Set((Array.isArray(steps) ? steps : []).map((s) => String(s || '').trim()).filter(Boolean))];
  if (!list.length && !lines.length && !copy.length) return null;
  const app = String(process.env.DATABRICKS_APP_NAME || '').trim();
  const label = who && String(name || '').trim() ? { principal_name: String(name).trim() }
    : who && who === String(process.env.DATABRICKS_CLIENT_ID || '').trim() && app ? { principal_name: `the Inspire App (${app})` } : {};
  return { statements: list, instructions: lines, steps: copy, principal: who, why: String(why || ''), ...label };
}

function folderPermission(folder, principal) {
  const path = String(folder || '').trim();
  const who = String(principal || '').trim();
  if (!path || !who) return null;
  return permissionRequired({
    steps: [
      `In Workspace, open ${path} > Share, add ${who} with Can Edit`,
      `databricks workspace get-status ${path}  (note its object_id)`,
      `databricks api patch /api/2.0/permissions/directories/<object_id> --json '{"access_control_list":[{"service_principal_name":"${who}","permission_level":"CAN_EDIT"}]}'`,
    ],
    principal: who,
    why: `The run writes its files to ${path}, and the App cannot write there yet.`,
  });
}

// One derivation for every read dialog: each privilege of `needs` (IMPLEMENT_READ_NEEDS for a person's reads, IMPLEMENT_SOURCE_NEEDS for
// the App's source check, which adds READ METADATA) is named on the object it is granted on. A dialog never keeps its own list.
function readStatements(name, principal, needs = IMPLEMENT_READ_NEEDS) {
  const who = String(principal || '').trim();
  const parts = String(name || '').replace(/`/g, '').split('.');
  if (!who || parts.length < 1 || parts.length > 3 || parts.some((p) => !p)) return [];
  const [catalog, schema, table] = parts;
  const objects = { catalog: [catalog], schema: schema && [catalog, schema], table: table && [catalog, schema, table] };
  // PERMISSION_DIALOG: these statements go to the Permission Required dialog, which copies them (REQ-131, REQ-260)
  return [...new Set(needs.filter(([, level]) => objects[level]).map(([privilege, level]) => (
    `GRANT ${privilege} ON ${level.toUpperCase()} ${objects[level].map((p) => `\`${p}\``).join('.')} TO \`${who}\``)))]; // PERMISSION_DIALOG
}

function readStatementsFor(names, principal) {
  return [...new Set((names || []).flatMap((n) => readStatements(n, principal)))];
}

function appReadStatements(table, appId) {
  return readStatements(table, appId, IMPLEMENT_SOURCE_NEEDS);
}

function appReadPermissions(found, appId, { wholeCatalogs = [] } = {}) {
  const warnings = [];
  const permissions = [];
  if (found.app_unreadable) {
    const offer = found.app_unreadable;
    const names = offer.tables.map((t) => t.table || t).join(', ');
    const principal = offer.app.id || appId;
    // The grants the App's plan still lacks (the same plan its check and the Grant button run on), refusal included: one list, no second one.
    // REQ-226: every read the App lacks is granted to the App's own identity, whatever principal the offer's statement named.
    const own = (Array.isArray(offer.grants) ? offer.grants : []).map((g) => String(g || '').replace(TO_GRANTEE, `TO \`${principal}\``));
    const permission = permissionRequired({ statements: own, principal, name: offer.app.name,
      why: `Discover reads ${names} as the Inspire App${offer.app.name ? ` (${offer.app.name})` : ''}, which cannot read ${offer.tables.length === 1 ? 'it' : 'them'} yet.`, wholeCatalogs });
    if (permission) permissions.push(permission);
    else warnings.push(require('./inspireImplement').discoverUnreadText(offer)); // lazy: inspireImplement requires this module at load
  }
  if (found.missing && found.missing.length) {
    const names = found.missing.map((m) => m.table).join(', ');
    const statements = found.missing.flatMap((m) => appReadStatements(m.table, appId));
    const permission = permissionRequired({ statements, principal: appId,
      why: `Discover reads ${names} as the Inspire App, which cannot read ${found.missing.length === 1 ? 'it' : 'them'} yet.`, wholeCatalogs });
    if (permission) permissions.push(permission);
    else warnings.push(`Discover reads as the Inspire App, which cannot read ${found.missing.map((m) => `${m.table} (${m.reason})`).join(', ')}`);
  }
  return { warnings, permissions };
}

function builderPermission(catalog, builderGrant, builder) {
  return permissionRequired({ statements: [...readStatements(catalog, builder), builderGrant], principal: builder,
    why: `Inspire cannot write to this schema yet. Your data owner grants it:` });
}

module.exports = { folderPermission, permissionRequired, readStatements, readStatementsFor, appReadStatements, appReadPermissions,
  builderPermission };
