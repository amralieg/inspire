import { readFileSync } from 'node:fs';
// The job re-mints the OAuth token every 20 min into WALK_TOKEN_FILE (a token lives about an hour; a lifecycle walk runs longer): read it fresh on every call.
export function walkToken(env = process.env, read = readFileSync) {
  if (env.WALK_TOKEN_FILE) { try { const t = String(read(env.WALK_TOKEN_FILE, 'utf8')).trim(); if (t) return t; } catch { /* file not written yet: fall back to the env token */ } }
  return env.WALK_TOKEN || '';
}
