// The Classify step lets Next through only with two tables left in (app/frontend/src/lib/classifyTree.js classifyReady). A table in a catalog the walk identity cannot read (--unreadable) is listed with 0 tables to switch in (classifyTree.js CANNOT_READ), so it never counts: a scope with one readable table waits 600 s on a disabled Next.
export const MIN_TABLES = 2;
import { tablesToTick } from './walkpick.mjs';
export const readableTables = tablesToTick; // one --unreadable rule (full or short names) for ticking and for the two-table guard
const argUnreadable = () => { const i = process.argv.indexOf('--unreadable'); return i >= 0 ? process.argv[i + 1] || '' : ''; }; // journey.mjs calls tablesProblem(TABLES) (decided test); the walk's own --unreadable is read here
export const tablesProblem = (tables, unreadable = argUnreadable()) => { const n = readableTables(tables, unreadable).length; return n < MIN_TABLES ? `--tables needs at least ${MIN_TABLES} tables that are readable (the Classify step keeps Next disabled below that; --unreadable ones do not count); got ${n}` : ''; };
