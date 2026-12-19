# a1471node result (REQ-1471)

Premise check: the brief's root cause (the runner ships or downloads a node binary for one CPU architecture) is not in the code or the run evidence.

Evidence:
- app/scripts/serverless_ci_runner.py runs `node --test` from PATH. No code in the tree downloads, unpacks or ships a node binary. Closing grep (whole tree, excluding node_modules, dist, .git) for `linux-x64|linux-arm64|node-v[0-9]|nodejs.org|Exec format` finds only esbuild entries in app/backend/package-lock.json, plus unrelated databricks-cli/genie asset code that already picks by platform.machine() (app/inspire_lib.py). No `platform.machine` use is missing anywhere that selects a node/npm binary, because none exists.
- Old backend runs on the aws profile at b27a6ed3 (read only, no new run submitted): one run ended with exit code 0 and node pass=11 fail=0 on Node v22 (run id ending 527); another failed with `MODULE_NOT_FOUND: Cannot find module 'express'` required from app/backend/test/support/implementApp.js (run id ending 603, node_pass 0, node_fail 1). Node executes on serverless on both architectures seen here; there is no "Exec format error" in either output. I found no run output on any profile that contains it.
- Real root cause of the failing backend files: app/backend dependencies (express etc.) are never installed on serverless, because serverless has no npm and nothing installs packages at run time (the c104fx08r7 finding, CLAUDE.md section 5). Only backend test files that need no express pass. An architecture switch cannot fix this.

Decision: no code change. An arch-selection test would be a tautological, zero-caller change (nothing calls a node-binary picker), which CLAUDE.md section 5 forbids. No serverless run submitted (the proof run would prove a fix that does not exist; the CI hold stays). No resources created (D-33): none.

Options for the coordinator (recommended first):
1. Make the backend suite honest: refuse backend files whose `require` of a package is not resolvable (or ship a prebuilt app/backend node_modules tarball as an asset built per arch, which would be the only place an x64/arm64 choice is real). Needs a new brief with this root cause.
2. Keep the backend suite GitHub-CI-only on serverless like shell and frontend.

Lines added/removed: src 0/0, tests 0/0. Raw pass counts: none run.

BLOCKED premise false: no node binary is shipped by arch; backend runs fail with MODULE_NOT_FOUND express (no npm on serverless), not Exec format error
