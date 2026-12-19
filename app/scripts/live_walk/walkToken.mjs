// REQ-515 (no playwright import, so tests load it): the token lasts about an hour; walk_job.py keeps a fresh one in WALK_TOKEN_FILE. A long walk reads it per call.
import { readFileSync } from 'node:fs';
export function currentToken(env = process.env, read = readFileSync) {
  if (env.WALK_TOKEN_FILE) { try { const t = String(read(env.WALK_TOKEN_FILE, 'utf8')).trim(); if (t) return t; } catch { /* keep the start token */ } }
  return env.WALK_TOKEN || '';
}
