// REQ-393 (REQ-392 option A): the built App has no Agent page. Pure-node companion of req393_agent_off.test.mjs: no source file of the
// shell renders the Agent page, the side rail or a side nav, so no experience (agentic, both, ui) can show them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const files = readdirSync(SRC).filter((f) => /\.(jsx|js)$/.test(f));

test('REQ-393: no shell source renders [data-agent-page], [data-rail] or a nav.side', () => {
  assert.ok(files.length > 20, 'the shell sources were found');
  const hits = [];
  for (const f of files) {
    const s = readFileSync(join(SRC, f), 'utf8');
    if (/data-agent-page|data-rail\b|className=["'`](?:[^"'` ]* )?side(?: [^"'`]*)?["'`]/.test(s)) hits.push(f);
  }
  assert.deepEqual(hits, [], 'files that still render the Agent page or side rail');
});

test('REQ-393 must-fail case: the matcher catches a planted Agent page', () => {
  assert.ok(/data-agent-page|data-rail\b/.test('<section data-agent-page="">'));
});
