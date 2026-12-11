# Verification report, inspire coordinator 47 (session 3518174583374940), 2026-12-07 ~17:25Z

| | Claim | How checked (command) | Result | Evidence |
|---|---|---|---|---|
| 🟢 | GitHub login is amralieg, push on both repos | `gh auth status`; `gh api repos/amralieg/{inspire,inspire-ops} --jq .permissions.push` | PASS | amralieg, scopes gist/read:org/repo; push true/true |
| 🟢 | my-uae login | `databricks current-user me -p my-uae` | PASS | amr.ali@databricks.com, active |
| 🟢 | Serverless works | `jobs submit` of smoke.py (client 2, `email_notifications: {}`) | PASS | run 828023040342298 TERMINATED SUCCESS |
| 🟢 | Serverless can host CI | probe.py (client 4) | PASS | run 889928108645291: Ubuntu 24.04 aarch64, 4 cores, 15 GB, Python 3.12, node/git/uv/apt-get present, nodejs.org, npm, GitHub and PyPI reachable; libatk, libxkbcommon and libcups missing (unpack without root) |
| 🟢 | Walk credentials (`inspire_walk`) | client-credentials token exchange, SP lookup and app ACL (values never printed) | PASS | keys client_id, client_secret; SP `inspire_test_nonadmin` (id 146476659091185) active; token exchange OK; CAN_USE on app `inspire-rc2g-uae` through group `users` |
| 🟢 | Inspire repo head | `git fetch --prune` | PASS | main `50919078` (2026-12-03), 1,189 remote branches (+HEAD) |
| 🟢 | inspire-ops head | `git fetch --prune` | PASS | main `5112573` (2026-11-13), 1 branch |
| 🟢 | Integration branch | swarm/W_SETUP + audit name `int/rc11`; `git log -1 origin/int/rc11` | PASS | `int/rc11` = `0f8e61c3` (integ27, 05:32Z 7 Dec). Accepted-not-promoted: `lane/c46_integ28` = `b1f0c4d0` |
| 🟢 | State: swarm state branch | `git log -1 origin/scratch/c44-swarm` | PASS | `fd37e26c` 05:32Z; swarm/W_SETUP.md, swarm/COORDINATOR, briefs W01..W92 |
| 🟢 | State: public requirements ledger | `git log -1 origin/int/rc11 -- app/docs/requirements/ledger.md` | PASS | `0dfe1a59` 01:33Z 7 Dec; 962 rows (stale, see audit) |
| 🟢 | State: inspire-ops handover, rules, old ledger | `git log -1 origin/main -- ...` | PASS | `5112573` 13 Nov (old; superseded by c44-swarm) |
| 🟢 | State: 07:34Z audit of coordinator 46 | local `~/inspire-audit/` (STARTER_PROMPT.md, branch_status.txt, branch_conflicts.txt) | PASS | not in git yet; copied into coord47/ |
| 🔴 | Coordinator 46 working ledger, agent_state.md, integ scripts, kwalk evidence, serverless CI runner | listed in audit as kept only in the dead sandbox `~/claude/inspire` | LOST | rebuild: ledger rows C47-P0-01 (CI runner) and C47-P0-08 (integ script) |
| 🟢 | 0 active runs on my-uae | `jobs list-runs --active-only` | PASS | 0 |
| 🟢 | No Inspire job has email/webhook subscribers | `jobs list` + per-job settings | FIXED | job 25266857853401 (generated MVP job, paused) had on_failure email to Amr, now `{}`; logged C47-OPS-01 |
| 🟢 | No unsubmitted Inspire runs will start | schedule scan | FIXED | job 1056620571045164 (generated MVP job) was UNPAUSED daily 06:00 UTC, now PAUSED; logged C47-OPS-02 |
| 🟢 | Old Omnigent sessions | `sys_project_list project=inspire include_archived=true` | FIXED | coordinators 43, 44, 45, 46 and 58 workers (07–92) archived; 2 had shown `running` (60, 91) |
| 🟢 | Omnigent scheduled tasks | `sys_scheduled_task_list` | PASS | none. Coordinator 46's "scheduled prompt fired" cron lived in its dead sandbox |
| 🟢 | Unmerged branch count | ancestor-of or named-in `int/rc11` + integ28 | PASS | 330 unmerged (151 pushed since 30 Nov), 702 ancestors, 158 squashed by name |
| ⚪ | Open ledger rows | public ledger state column | UNKNOWN-exact | ~503 not DONE/OUT/SUPERSEDED (OPEN 317, DEV 63, INT2/3 49, BUILDING 41, LOCAL 20, REOPENED 6, HANDOFF 5); 308 LIVE-PASS-style. Re-derivation: C47-LED-01 |
| 🟡 | Rule conflict | CLAUDE.md §1/§4 (main moves on owner acceptance) vs this prompt (main after full suite green on my-uae) | DECIDED | D-C47-01: the prompt is Amr's written acceptance rule; main is fast-forwarded only after full suite + walks green on my-uae, recorded here. Tag "latest" is left for Amr |
