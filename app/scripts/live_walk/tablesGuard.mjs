// The Classify step lets Next through only with two tables left in (app/frontend/src/lib/classifyTree.js classifyReady). A table in a catalog the walk identity cannot read (--unreadable) is listed with 0 tables to switch in (classifyTree.js CANNOT_READ), so it never counts: a scope with one readable table waits 600 s on a disabled Next.
export const MIN_TABLES = 2;
import { tablesToTick } from './walkpick.mjs';
export const readableTables = tablesToTick; // one --unreadable rule (full or short names) for ticking and for the two-table guard
const argUnreadable = () => { const i = process.argv.indexOf('--unreadable'); return i >= 0 ? process.argv[i + 1] || '' : ''; }; // journey.mjs calls tablesProblem(TABLES) (decided test); the walk's own --unreadable is read here
// REQ-387 (frontend/src/lib/inspireOwnObjects.js OWN_SCHEMA_PATTERN): the Data step never lists a schema named _inspire_*, so a fixture there fails W03 with a 20 s click timeout on the schema row (c104w19r1 run 59105555254629). Copy the tables to a plain schema.
const OWN_SCHEMA = /^_inspire_/;
export const hiddenSchemaTables = (tables) => (tables || []).filter((t) => OWN_SCHEMA.test(String(t).split('.')[1] || ''));
export const tablesProblem = (tables, unreadable = argUnreadable()) => { const hid = hiddenSchemaTables(tables); if (hid.length) return `--tables ${hid[0]} is in a schema named _inspire_*, which the Data step hides on purpose (REQ-387); copy the tables to a schema with another name`; const n = readableTables(tables, unreadable).length; return n < MIN_TABLES ? `--tables needs at least ${MIN_TABLES} tables that are readable (the Classify step keeps Next disabled below that; --unreadable ones do not count); got ${n}` : ''; };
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
