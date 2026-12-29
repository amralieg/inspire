import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STANDING_SCENARIOS } from './standingScenarios.mjs';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));

export function runStandingScenarios(list = STANDING_SCENARIOS, root = REPO) {
  const failed = list.filter((s) => s.always && spawnSync('node', ['--test', '--test-force-exit', join(root, s.test)], { cwd: join(REPO, 'app'), stdio: 'ignore', env: { ...process.env, NODE_TEST_CONTEXT: undefined } }).status !== 0).map((s) => s.id);
  return { failed };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { failed } = runStandingScenarios();
  console.log(failed.length ? `failed: ${failed.join(', ')}` : 'all standing scenarios pass');
  process.exit(failed.length ? 1 : 0);
}
