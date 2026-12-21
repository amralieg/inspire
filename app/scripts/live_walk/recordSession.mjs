// REQ-1560: a walk that starts a Discover, Match or Build appends the Inspire session id it created to $WALK_SESSION_FILE (one id per line),
// so walk_job.py's teardown can tell this walk's assets from another walk's. A no-op when the variable or the id is missing.
import { appendFileSync } from 'node:fs';
export function recordSession(id, file = process.env.WALK_SESSION_FILE) {
  if (!file || !id) return false;
  appendFileSync(file, `${String(id).trim()}\n`);
  return true;
}
