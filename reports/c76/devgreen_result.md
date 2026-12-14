# C76 dev green (REQ-070)

Runs: aws baseline 1058177750927259 (dev 5f380d04e, 11 red shards with failing tests), dev on my-gcp 975016892679721 (dev 82d019cfd, 8 red shards), fix gate 22727019856986 (my-gcp, 76b662b2c).

## Red tasks on dev 82d019cfd (my-gcp 975016892679721), first failing test and cause

| Shard | First failing test | Cause | Status |
|---|---|---|---|
| backend_3of4 | Start re-checks before each run (modelSelfCheck.test.js) and Start page block carries the same steps | Real bug: a launch's model probe waited out a 429 (2+4+8 s), past the 8 s launch answer window, so /api/run answered 202 and a rate limit delayed the launch. Both reproduced locally. | FIXED 76b662b2c (server.js, probe attempts=1); the existing decided tests are the fail-first proof |
| backend_1of4 | repoRoot.test.js "the repo root holds only the installer, README, LICENSE, CLAUDE.md" | Tracked root reports/ breaks it, while reports_catalog_literal_test.py (REQ-1042) requires tracked reports/. Two decided tests conflict. | NEEDS OPUS DECISION (move reports under app/ and update the guard, or allow reports/ at the root) |
| backend_4of4 | req593a_identity.test.js "the list names only routes that use the SP token" | Stale list entry: POST /api/run/check keeps its SP-token use two calls deep (checkLaunchReads) after REQ-793, where the scan does not follow. | NEEDS OPUS DECISION (list or scanner change in a decided test) |
| backend_2of4 | c32Stab2 RC7W-W1a-07 (also "installer python tests" via installer_1of1) | Stale test: checks do run in parallel (done by 1.2 s of 300 ms/call), but the whole launch with 300 ms per call takes about 8.5 s, past the 8 s answer window (REQ-C65-RUNLAUNCH), so the test sees 202 not 200. Reproduced locally. | NEEDS OPUS DECISION (test must set INSPIRE_LAUNCH_ANSWER_MS or accept 202) |
| installer_1of1 | test_starter EntryTest test_the_data_catalogs_are_a_notebook_widget... | Stale test: C66-INST-NODEPLOY makes a run() returning None fail the install; the test's fake load_entry (seen.append) returns None. Reproduced locally. | NEEDS OPUS DECISION (fake must return a context; no assertion changes) |
| checks_1of1 | ::fail leak | Leak scan needs repo secrets, absent on serverless (ci.yml line 222-228); infra, not product. Red in both runs. | NOT A PRODUCT RED; needs an infra decision |
| frontend_37of64 | monitor: one discover row fires the run review exactly once | Not reproduced; not in the aws baseline; timing flake suspected. UNPROVEN. | not worked |
| frontend_64of64 | Use cases tab of a 600 use case run shows the last row title within 3 s | Same; timing on serverless. UNPROVEN. | not worked |

Reds in the aws baseline that are green on current dev (my-gcp): backend_3of4 Run again, demo walk, L1-x launch probes, folder probes (not reproduced on 82d019cfd); frontend_35/43/56/57/58, shell_3of12.

## Before and after

Before: 8 red shards on my-gcp (975016892679721). After: see the gate 22727019856986 line below.
Not worked: the five decisions above, the two frontend timing reds, the leak scan.

Local note: the frontend npm install is blocked by the egress firewall, so local backend runs used a stub react in the ignored node_modules.
