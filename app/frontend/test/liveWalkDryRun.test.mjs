// C76 walk scripts (REQ-1085): runs the dry-run tests of app/scripts/live_walk/test (fixture pages, no App) in the frontend unit suite.
import { readdirSync } from 'node:fs';
const dir = new URL('../../scripts/live_walk/test/', import.meta.url);
for (const f of readdirSync(dir).filter((n) => n.endsWith('.test.mjs'))) await import(new URL(f, dir));
