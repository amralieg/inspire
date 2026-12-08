# WS-CUJ-C builder brief (common part; your own part is in your prompt)

You are a builder of WS-CUJ-C 49.5 (restarted 2026-12-08), under inspire coordinator 49 (session 3155784539721188), acting on Amr's delegated authority. Goal: every CUJ in your slice of `coord47/ws/cuj_c.md` green-walked live on Databricks serverless, or red with a root cause.

## Where things are
- Product code (read only for you): `~/c49/cuj_c/base` = inspire `lane/c47_integ31` at 10c97ed1 (the App still serves integ28 b1f0c4d0 until WS-DEPLOYWALK installs integ31). Inspire frontend `app/frontend/src` (pages/, components/ e.g. ImplementCardActions.jsx, UseCaseCard.jsx, VibeFeatures.jsx, UninstallManyDialog.jsx, MvpProgress.jsx), backend `app/backend/implementRoutes.js` (all /api/inspire/implement/* routes), generated App shell `app/agent/agent/app_shell` (its web src is the generated App UI). Public ledger `app/docs/requirements/ledger.md` for REQ text. Read `CLAUDE.md` there.
- Walk harness: inspire-ops branch `state/c47-cuj-c`, folder `coord47/walk/cuj_c/` (copy of WS-DEPLOYWALK's: submit_walk.py, walk_job.py, walk_task.sh, walklib.mjs, notify_audit.py). Reference walks to copy patterns from: inspire-ops `origin/state/c47-deploywalk` `coord47/walk/journey.mjs`, `smoke.mjs`, `explore*.mjs`, and `coord47/ws/deploywalk*.md` (read them; journey phase start walks Home > Get Started > wizard > launch > Monitor and is green).
- App: https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com. Walk data: schema `inspire_kinds_rc7.c47_walk` (bakehouse sales_* tables, nyctaxi_trips). Profile `my-uae`.

## Your own checkout
- `git clone -q -b state/c47-cuj-c ~/c49/cuj_c/ops ~/c49/cuj_c/ops_<topic> && cd ~/c49/cuj_c/ops_<topic> && git config gc.auto 0 && git config maintenance.auto false && git remote set-url origin https://github.com/amralieg/inspire-ops` then `git checkout -b state/c47-cuj-c-<topic>`. Put your scripts in `coord47/walk/cuj_c/` named `cujc_<topic>*.mjs`, results in `coord47/ws/cuj_c_<topic>.md` (rows: Id | Item | Branch | SHA | Status | Evidence). Never edit other builders' files, never push to state/coord47, state/c47-cuj-c, main, int/*. Push your branch at least every 30 min; WS-CUJ-C merges it.
- Commit: `git -c user.name="inspire coordinator 47" -c user.email=16246309+amralieg@users.noreply.github.com commit`, message ends with `Co-authored-by: Isaac <no-reply@databricks.com>`.

## How to walk
- Submit (use python3.11; the box python3 is 3.6 and fails): `cd ~/c49/cuj_c/ops_<topic>/coord47/walk/cuj_c && python3.11 submit_walk.py cujc_<topic>.mjs --label c47c_<topic>_<short> [--no-wait] -- <script args>`. It uploads every .mjs/.sh in that folder, runs on serverless with no notifications, mints the walk SP token in the job, and prints per-row RAG. Results: `/Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/<label>_<stamp>/` (results.json, shots/, walk.log); export with `databricks workspace export <path> --format AUTO -p my-uae`. You may run several walks in parallel (use --no-wait and poll with `databricks jobs get-run <id> -p my-uae`).
- Each CUJ: start at the home page and click the real journey (no deep links unless the journey itself is a link from the product). Matrix: 1440x900, 1280x800, 390 phone (walklib VIEWPORTS), light and dark. Each row = one REQ check: one screenshot `shots/<ROWID>_<viewport>_<theme>.png`, its own console errors, page errors and 4xx/5xx (walklib mark/since), one RAG. Never filter errors out to get green; an expected 4xx must be justified in the row detail. One RAG per CUJ = worst row.
- Locally: only `node --check` and at most one tiny test file. Never run browsers or suites on this box. Before any local work check `free -g` "available" >= 8 GB.

## Hard rules
1. Never print, log or commit a token or secret. Never search for tokens.
2. Everything you create on the App (runs, sessions, use case renames, builds, vibes, alerts) is prefixed or named `c47c_`. Only vibe, roll back, rebuild, rename or uninstall MVPs/use cases WS-CUJ-C built itself (listed in `coord47/ws/cuj_c_setup.md` on branch `state/c47-cuj-c-setup`). Other sessions' runs and Apps: read-only.
3. Rule 7: in the Build MVP wizard, CLEAR the failure-email field (it is pre-filled) before Build, and assert it is empty. After every walk that may have created a job run `python3 notify_audit.py --fix` and paste its summary line into your results file.
4. Never create catalogs, never run GRANTs or permission changes. A safety-classifier denial = BLOCKED, logged with the exact error, never routed around.
5. Never weaken a check to get green. A red gets a root cause with evidence (file:line in ~/c49/cuj_c/base, network response, screenshot) and a proposed fix; do not edit product code: report it, WS-CUJ-C opens the fix lane.
6. Do not cancel or touch jobs/runs/sessions you did not create.

## Report
When done (or blocked), final message: `DONE|PARTIAL|BLOCKED <SHA> on state/c47-cuj-c-<topic>`; one line per CUJ: id, RAG, walk run id, results folder; each red: root cause + file:line + proposed fix; notify_audit summary.

## Restart notes (coordinator 49, binding, override the above where they differ)
- Host is Arclet amr-arclets, shared. Worktrees/clones under ~ are lost if it restarts: commit and push at least every 30 min, and push a branch as soon as it has a commit.
- In every clone/worktree: `git config gc.auto 0` and `git config maintenance.auto false`. Never run `git gc` or `git repack`.
- Product lanes (only when your brief says so): `git -C ~/workspace/inspire worktree add ~/c49/cuj_c/<lane> -b <lane> origin/lane/c47_integ31`, then the two git config lines. Never change the branch of ~/workspace/inspire or ~/workspace/inspire-ops.
- CI RUNNER RULE (c50): only the runner at state/coord47 HEAD (9ae1678 or later), i.e. the shared ~/workspace/inspire-ops copy, never a private copy; compare lane vs a base built by the same runner.
- Serverless CI: `git -C ~/workspace/inspire fetch -q origin && /usr/bin/python3.12 ~/workspace/inspire-ops/coord47/ci/submit_ci.py <pushed sha> --only <suites> --label c47c_<topic>` (or `--uifile <path>` for one frontend ui test), then `/usr/bin/python3.12 ~/workspace/inspire-ops/coord47/ci/collect_ci.py <run_id>`. Note: ~/workspace/inspire-ops is the shared checkout; read only, never switch its branch. Use python3.12 (or 3.11) for submit_walk.py too.
- Egress is firewalled; npm/pip only via internal proxies. A blocked hostname: report it, never work around it.
- Locally: syntax checks and at most 3 targeted test files. Check `free -g` available >= 8 GB first.
- Never subscribe anyone to anything: every job you create has `"email_notifications": {}` and no webhooks.
- Never use `git stash` (stash, pop or apply) in any worktree or clone: the stash stack is shared across worktrees. Set work aside with a WIP commit on your own branch.
- Git shim: on "[dbgit] Rate limit reached ... retry in Ns" wait and retry; never bypass it. Verify a push with `git fetch -q origin <br> && git rev-parse FETCH_HEAD`.
- Frontend: prove a lane with `--uifile <bare file name>` on its own and named neighbour tests; never `--only frontend`.
