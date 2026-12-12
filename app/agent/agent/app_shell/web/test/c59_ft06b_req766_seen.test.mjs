import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// REQ-766 (c49 CUJ-C walk C47-CUJ-C-F22): Mark done / One by One returned 400 "send seen: for each record_key, the valid_from_us of the version you saw".
// Class check: every client body that acts on record_keys (a write to records/act, not a read or an agent prepare) must carry seen for those keys.
const SRC = join(import.meta.dirname, '..', 'src');
const READS = /agentPrepare\(|draftMessage\(|<ActionRow|claim\.record_keys|block\.record_keys|body\.record_keys|body\?\.record_keys|c\.body|recordKey\)/;

test('REQ-766: every record_keys act body in the web source sends seen, so Mark done never gets the 400', () => {
  const missing = [];
  let sites = 0;
  for (const file of readdirSync(SRC).filter((f) => /\.(jsx?|mjs)$/.test(f))) {
    const lines = readFileSync(join(SRC, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!/record_keys\s*:/.test(line) || READS.test(line)) return;
      sites += 1;
      const body = lines.slice(i, i + 3).join(' ');
      if (!/\bseen\b/.test(body)) missing.push(`${file}:${i + 1}`);
    });
  }
  assert.ok(sites >= 8, `found the act sites (${sites})`);
  assert.deepEqual(missing, [], `record_keys act without seen: ${missing.join(', ')}`);
});
