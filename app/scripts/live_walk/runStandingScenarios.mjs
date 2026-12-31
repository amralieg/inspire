import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STANDING_SCENARIOS } from './standingScenarios.mjs';

const TAIL = 1500;
const REPO = fileURLToPath(new URL('../../../', import.meta.url));

export function runStandingScenarios(list = STANDING_SCENARIOS, root = REPO) {
  const errors = {};
  for (const s of list.filter((x) => x.always)) {
    const r = spawnSync('node', ['--test', '--test-force-exit', join(root, s.test)], { cwd: join(REPO, 'app'), encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
    if (r.status !== 0) errors[s.id] = `${r.error ? r.error.message + '\n' : ''}${(r.stderr || '').slice(-TAIL)}${(r.stdout || '').slice(-TAIL)}`;
  }
  return { failed: Object.keys(errors), errors };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { failed, errors } = runStandingScenarios();
  console.log(failed.length ? `failed: ${failed.join(', ')}\n${failed.map((id) => `--- ${id}\n${errors[id]}`).join('\n')}` : 'all standing scenarios pass');
  process.exit(failed.length ? 1 : 0);
}
