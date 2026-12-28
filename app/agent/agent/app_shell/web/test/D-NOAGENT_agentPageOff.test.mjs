// D-NOAGENT (Amr 2026-11-16, reaffirmed REQ-392): the Agent page is fully off for every experience. ALREADY-ON-DEV; the browser proofs are
// req392AgentHidden.test.mjs and req393_agent_off.test.mjs; this pure-node proof reads the shell sources: no Agent page, no 'agent' sub-route.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const app = readFileSync(fileURLToPath(new URL('../src/App.jsx', import.meta.url)), 'utf8');

test('D-NOAGENT: App.jsx has no Agent page component, route or nav item', () => {
  assert.ok(!/<AgentPage\b|AGENT_PAGE_SHOWN|data-agent-page/.test(app), 'no Agent page is rendered or flagged on');
  assert.ok(!/id:\s*['"]agent['"]/.test(app), 'no nav item with id agent');
});

test('D-NOAGENT: the row-named browser proofs are present', () => {
  for (const f of ['req392AgentHidden.test.mjs', 'req393_agent_off.test.mjs', 'dNoagentAgentHidden.test.mjs']) {
    assert.ok(readFileSync(fileURLToPath(new URL(`./${f}`, import.meta.url)), 'utf8').length > 0, f);
  }
});
