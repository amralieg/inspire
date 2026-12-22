// REQ-311: the pure rules of the Permission Required dialog's Request access, shared by the App and the MVP shell. No imports.

// The button is offered only when a destination is set for a securable the person can request.
export function offerShown(offer) {
  return Boolean(offer && offer.offered === true);
}

// The one plain line after a send: where the request went, or why it was not sent.
export function accessRequestResultText(result) {
  if (!result) return '';
  if (result.sent) {
    const where = Array.isArray(result.destinations) ? result.destinations.filter(Boolean).join(', ') : '';
    return where ? `Request sent to ${where}` : 'Request sent';
  }
  const reason = String(result.reason || '').trim();
  return reason ? `Request not sent: ${reason}` : 'Request not sent';
}

// The grant statements the dialog shows, in their dialog order, for the check and the send.
export function statementsOf(permissions) {
  return (permissions || []).flatMap((p) => (Array.isArray(p?.statements) ? p.statements : []));
}

// REQ-406: Request access always opens the Databricks request form when the in-App send does not go through. The form is the Catalog
// Explorer page of the first securable (the backend builds it), and the rest are listed as plain links. The person sees one plain line,
// never a raw API error.
// c36: the page opens on the Permissions tab (? or & as the URL needs), where "Request permission" is. The App's backend URLs already end
// with it (explorerUrl); the MVP shell's backend (shell_core.py) does not, so this one helper adds it for both.
const withTab = ({ url, ...link }) => ({ ...link, url: /[?&]activeTab=permissions\b/.test(url) ? url : `${url}${url.includes('?') ? '&' : '?'}activeTab=permissions` });

export function requestFormLink(links) {
  const link = (Array.isArray(links) ? links : []).find((l) => l && l.url);
  return link ? withTab(link) : null;
}

export function otherRequestLinks(links) {
  return (Array.isArray(links) ? links : []).filter((link) => link && link.url).slice(1).map(withTab);
}

// c36: the line after the API took the request.
export const requestSentText = (result) => `${accessRequestResultText(result)} through Databricks. You get an email when it is granted. Then click Try again.`;

// c23: the securable one statement names ("GRANT ... ON <TYPE> `a`.`b` TO ..."): its kind and dotted full name, or null.
const grantTarget = (statement) => {
  const m = /\bON\s+(CATALOG|SCHEMA|TABLE|VOLUME|VIEW)\s+(.+?)\s+TO\s/i.exec(String(statement || ''));
  return m && { kind: m[1].toUpperCase(), name: [...m[2].matchAll(/`([^`]+)`/g)].map((x) => x[1]).join('.') || m[2].trim() };
};
const statementNames = (statements) => new Set((statements || []).map(grantTarget).filter(Boolean).map((t) => t.name));

// c23: only the links of securables this dialog asks for. A link the statements do not name (a catalog outside the run) is never listed.
// With no statement naming a securable there is nothing to compare, so the links stay as they are.
export function linksOfRun(links, statements) {
  const list = Array.isArray(links) ? links : [];
  const names = statementNames(statements);
  return names.size ? list.filter((link) => link && names.has(link.full_name)) : list;
}

// c36: the objects the dialog's statements ask for, as the check route wants them (a view is a table, a volume is read through its schema).
export function statementObjects(statements) {
  const seen = new Map();
  for (const t of (statements || []).map(grantTarget).filter(Boolean)) {
    const type = { VIEW: 'TABLE', VOLUME: 'SCHEMA' }[t.kind] || t.kind;
    const full_name = t.name.split('.').slice(0, { CATALOG: 1, SCHEMA: 2, TABLE: 3 }[type]).join('.');
    seen.set(`${type}:${full_name}`, { type, full_name });
  }
  return [...seen.values()];
}

// c23: links sharing a catalog are one row with a count; a lone link stays a plain row. Order of first appearance is kept.
export function groupRequestLinks(links) {
  const groups = new Map();
  for (const link of (Array.isArray(links) ? links : []).filter((l) => l && l.url)) {
    const parent = String(link.full_name || '').split('.')[0];
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(link);
  }
  return [...groups].map(([parent, items]) => {
    const kinds = new Set(items.map((i) => i.type));
    const noun = kinds.size === 1 ? { TABLE: 'table', SCHEMA: 'schema', VOLUME: 'volume', CATALOG: 'catalog' }[[...kinds][0]] || 'item' : 'item';
    return { parent, items, label: items.length > 1 ? `${parent}: ${items.length} ${noun}s` : '' };
  });
}

// c42b: the one place the Permissions-page steps are written (plain text), for the App and the MVP shell.
export const requestStepLines = (name) => [
  `Click Open the Permissions page. It opens ${name} on the Permissions tab in a new browser tab.`,
  'On that page click Request permission.',
  'Pick SELECT (or the privilege needed) and click Request.',
  'Come back to this tab and click Try again.',
];

// REQ-797: when the browser blocks the new tab, the person is told exactly what to do instead of being left with a bare link.
export const blockedPageText = (name) => `Your browser blocked the new tab. Click the link below to open ${name} on its Permissions tab, then click Request permission, pick SELECT and click Request. Come back here and click Try again.`;

// REQ-799: the row-level Try again answer for one row: Accessible when its read check says readable, else the plain line to try again later.
export const STILL_NO_ACCESS = 'Still no access. Try again after the owner grants it.';
export const rowReadable = (body, fullName) => (body?.results || []).some((r) => r.readable === true && (!fullName || !r.full_name || r.full_name === fullName));
