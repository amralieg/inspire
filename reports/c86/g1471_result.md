# g1471 result (REQ-1471)

Premise check against origin/dev cbd61fded:
- The part of REQ-1471 that can be fixed in code is already on dev: 285c23b90 (serverless CI refuses missing test paths, refused suites and empty shards before submit; the failure message names suite, shard and first failing line) and b27a6ed39 (shell and frontend suites are refused with a clear message instead of crashing: serverless has no npm and installs nothing at run time). Test: app/agent/tests/test_serverless_ci.py, 46 passed locally on this branch (no code change here).
- b9732ed7b (a1471node) showed the 'node Exec format error' premise is false: no node binary is shipped per CPU architecture. The remaining backend failures are MODULE_NOT_FOUND 'express' because app/backend dependencies are never installed on serverless.
- What is NOT done: running node suites on serverless. It needs a node_modules install on the image (for example nodejs-wheel from the pypi proxy plus npm ci via the npm proxy, or a prebuilt per-arch node_modules asset). Its only proof is a serverless backend run, which the CI hold (D-G13-14) forbids on every profile. No code written for it: an unproven fix would be unverified. Needs a new brief once the hold lifts.
- Node suites are proven on GitHub CI of the pushed commit (the hold's rule).

Resources created (D-33): none. No App installed, no serverless run submitted.

REQ-1471 NOT-WALKABLE scratch/c98_g1471 (CI infrastructure, no UI); dev refusal fix 285c23b90 + b27a6ed39, 46/46 test_serverless_ci.py; backend node deps on serverless remain open pending hold
DONE 2805903ad
