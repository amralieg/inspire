// The Classify step lets Next through only with two tables left in (app/frontend/src/lib/classifyTree.js classifyReady); a one-table walk waits 600 s on a disabled Next.
export const MIN_TABLES = 2;
export const tablesProblem = (tables) => (tables.length < MIN_TABLES ? `--tables needs at least ${MIN_TABLES} tables (the Classify step keeps Next disabled below that); got ${tables.length}` : '');
