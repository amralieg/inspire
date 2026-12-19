// The Classify step lets Next through only with two tables left in (app/frontend/src/lib/classifyTree.js classifyReady). A table in a catalog the walk identity cannot read (--unreadable) is listed with 0 tables to switch in (classifyTree.js CANNOT_READ), so it never counts: a scope with one readable table waits 600 s on a disabled Next.
export const MIN_TABLES = 2;
import { tablesToTick } from './walkpick.mjs';
export const readableTables = tablesToTick; // one --unreadable rule (full or short names) for ticking and for the two-table guard
const argUnreadable = () => { const i = process.argv.indexOf('--unreadable'); return i >= 0 ? process.argv[i + 1] || '' : ''; }; // journey.mjs calls tablesProblem(TABLES) (decided test); the walk's own --unreadable is read here
export const tablesProblem = (tables, unreadable = argUnreadable()) => { const bad = tables.filter((t) => t.split('.').length !== 3 || t.split('.').some((x) => !x)); if (bad.length) return `--tables needs full catalog.schema.table names; not full: ${bad.join(', ')} (W03 would expand each short name as a catalog and time out)`; const n = readableTables(tables, unreadable).length; return n < MIN_TABLES ? `--tables needs at least ${MIN_TABLES} tables that are readable (the Classify step keeps Next disabled below that; --unreadable ones do not count); got ${n}` : ''; };
// C93-INSTALL-NOREADGRANT: the Data step's amber row "go/inspire cannot read this yet" (CatalogGrid.jsx, state 'app') only files an access request to the data owner, it never grants,
// so clicking it cannot make checkboxes appear. The installer grants read on the data catalogs picked at install, never on the install catalog in normal mode (inspire_setup.py _read_catalogs, test_setup.py SAMECAT).
export const APP_CANNOT_READ = 'go/inspire cannot read this yet';
export const appCannotReadProblem = (cat, sch, pageText) => String(pageText || '').includes(APP_CANNOT_READ)
  ? `the App service principal cannot read ${cat}.${sch}: the Data step offers only a request to the data owner, not a grant. Reinstall with ${cat} picked in the installer's data-catalog setting and ${cat} not the install catalog (or grant USE CATALOG, USE SCHEMA, SELECT, BROWSE on ${cat} to the App service principal first)` : '';
// The check reads only the walk's own rows (its catalog, its schema, its readable TABLES): another catalog that is amber in the same grid is not this walk's problem (review4 of C93-INSTALL-NOREADGRANT).
// rows = [{ name: data-grid-row full name, text: the row's innerText }]
export const scopedGridText = (rows, cat, sch, tables = [], unreadable = argUnreadable()) => {
  const own = new Set([cat, `${cat}.${sch}`, ...readableTables(tables, unreadable)]);
  return (rows || []).filter((r) => own.has(r.name)).map((r) => r.text).join('\n');
};
export const gridRows = (page) => page.locator('tr[data-grid-row]').evaluateAll((l) => l.map((e) => ({ name: e.getAttribute('data-grid-row'), text: e.innerText })));

// REQ-512 walk: the Data tree can open already expanded (a draft or earlier pick of the same identity), so "Expand X" does not exist and a plain click times out after 20 s.
// Expand only when the node is collapsed; a node showing "Collapse X" is already open. `name` is a string (exact) or a RegExp over the part after the verb.
export async function expandIfCollapsed(page, name, { settle = async () => {}, timeout = 120000, first = false } = {}) {
  const re = (verb) => (typeof name === 'string' ? { name: `${verb} ${name}`, exact: true } : { name: new RegExp(name.source.replace(/^\^?/, `^${verb} `), name.flags) });
  const collapsed = page.getByRole('button', re('Collapse'));
  const expand = page.getByRole('button', re('Expand'));
  const pick = (l) => (first ? l.first() : l);
  try { await pick(expand).or(pick(collapsed)).waitFor({ timeout }); } catch (e) { // c104w91r7: a bare "locator.waitFor: Timeout" named neither the node nor what the tree held; list the Expand/Collapse buttons the DOM has, with aria-hidden and visibility
    const want = typeof name === 'string' ? name : name.source;
    const seen = await page.locator('button').evaluateAll((l) => l.filter((b) => /^(Expand|Collapse) /.test((b.getAttribute('aria-label') || b.innerText || '').trim())).map((b) => `${(b.getAttribute('aria-label') || b.innerText).trim()}${b.closest('[aria-hidden=true]') ? ' [aria-hidden]' : ''}${b.offsetParent ? '' : ' [hidden]'}`).slice(0, 60)).catch(() => []);
    throw new Error(`Data step: no Expand or Collapse button for ${want} after ${Math.round(timeout / 1000)} s (${String(e.message).split('\n')[0]}); tree buttons: ${(seen || []).join(' | ') || 'none'}`);
  }
  if (await pick(expand).count()) { await pick(expand).click(); await settle(); }
}

// REQ-338 (v338r2 run 494998856296019): a REVOKE on a table or schema cannot remove a SELECT the principal holds on the CATALOG, so SHOW GRANTS keeps it and the hook can never prove the revoke.
// `shown` is [{ on, rows }] with rows [principal, privilege, objectType, object]. Returns '' or the fixture fix.
export function inheritedGrantProblem(shown) {
  for (const s of shown || []) for (const r of s.rows || []) {
    if (/SELECT|ALL PRIVILEGES/.test(r[1]) && r[2] === 'CATALOG') return `the App SP's ${r[1]} is inherited from CATALOG ${r[3]}, so no table or schema REVOKE can remove it: put the fixture in a fresh catalog where the App SP holds no catalog-level SELECT (node scripts/live_walk/fixture338.mjs --mode setup)`;
  }
  return '';
}
