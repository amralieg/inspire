# Inspire coordinator 47 ledger

Single work ledger for coordinator 47 (session 3518174583374940). The product requirements ledger (REQ rows) stays `app/docs/requirements/ledger.md` in the inspire repo; rows here are work items, and REQ ids are named where they apply.
Integration branch `int/rc11`. Candidate `lane/c46_integ28`. Workspace: my-uae only. CI: `coord47/ci/` (serverless).

| Id | Item | Branch | SHA | Status | Owner session | ETA (UTC) | Evidence |
|---|---|---|---|---|---|---|---|
| C47-P0-01 | Rebuild serverless CI runner (lost with c46 sandbox): mirrors ci.yml, 44 shards | state/coord47 coord47/ci | - | IN PROGRESS | c47 | 12-07 18:00 | smoke 828023040342298, probe 889928108645291, first run 729204057558157 |
| C47-P0-02 | Full CI of integ28 | lane/c46_integ28 | b1f0c4d0 | IN PROGRESS | c47 | 12-07 18:00 | run 729204057558157 |
| C47-P0-03 | Fix integ28 reds (split into lanes once CI reports) | lane/c47_* | - | NOT STARTED | WS-FIX | 12-08 00:00 | - |
| C47-P0-04 | Install integ28 on my-uae through the workspace installer; prove setup wizard skipped | lane/c46_integ28 | b1f0c4d0 | DONE | WS-DEPLOYWALK 3518174583375260 | - | run 1012739331746600 SUCCESS; bundle_20261207_182214, deployment 01f1f26b41401acfbe84c9a48dbcfc7f RUNNING; /api/defaults envSkipsSetupWizard=true; served index-W5TRoCsG.js = build; tool coord47/walk/install_sha.py on state/c47-deploywalk 61ec3df |
| C47-P0-05 | Port walk scripts to my-uae + serverless headless runner (desktop 1440x900, 1280x800, phone 390; light+dark; home through full journey) | state/coord47 coord47/walk | - | NOT STARTED | WS-WALK | 12-07 22:00 | kwalk/ on inspire-ops main (old paths) |
| C47-P0-06 | Walks green on integ28 incl. E2E T-E2E-01..06 (MVP build, open generated App) | - | - | NOT STARTED | WS-WALK | 12-08 02:00 | - |
| C47-P0-07 | Promote integ28 to int/rc11 (fast-forward) after CI + walks green | int/rc11 | - | NOT STARTED | c47 | 12-08 03:00 | - |
| C47-P0-08 | Recreate integ script (squash accepted branches in order, full regen) | state/coord47 coord47/scripts | - | NOT STARTED | c47 | 12-07 21:00 | lost rc_work/c46/integ*.sh |
| C47-P0-09 | Fast-forward main to int/rc11 after full suite + walks green on my-uae (D-C47-01) | main | - | NOT STARTED | c47 | after ledger 100% | - |
| C47-BUG-01 | E2E T-E2E-04..06 red at stop time (MVP build failed ~50 min; no valued row with Build MVP) | - | - | NOT STARTED | WS-WALK | 12-08 | audit 07:34Z |
| C47-BUG-02 | int/rc11 fails 5 implement* tests (implementWizard, implementKpiFilter, implementRoutes, 2x implementKpiTarget) | - | 0f8e61c3 | NOT STARTED | WS-FIX | 12-08 | audit 07:34Z; recheck in run 729204057558157 |
| C47-BUG-03 | sqlStatements.test.js 'two reads in one request share one deadline' assumes flat 2 s poll; fails after c46_slow2 (decided-test contradiction) | lane/c46_slow2 | 390812a3 | BLOCKED | Amr | - | test must not be edited; Amr decides: keep backoff (REQ-E2E-02) or keep test |
| C47-BUG-04 | docgen tests c25 (a),(f), L7, c26 (c),(g)x2 failing after w83b | - | - | NOT STARTED | WS-FIX | 12-08 | audit 07:34Z |
| C47-BUG-05 | REQ-UPG-01 upgrade test ('seed again after assets') died mid-run on the 403 | - | - | NOT STARTED | WS-WALK | 12-08 | audit 07:34Z |
| C47-REDO-01 | W87 lost commit 390e44722: REQ-593d policied-table message fix | lane/c47_redo593d | - | NOT STARTED | WS-FIX | 12-07 23:00 | coord47/workers_51_92.md |
| C47-REDO-02 | W90 lost commit 4c1087739: REQ-594m no nested button | lane/c47_redo594m | - | NOT STARTED | WS-FIX | 12-07 23:00 | coord47/workers_51_92.md |
| C47-REDO-03 | W87/W89/W90/W91 CI triage notes lost; redo from run 729204057558157 | - | - | NOT STARTED | WS-FIX | 12-07 22:00 | - |
| C47-REDO-04 | W87 prompt-calibration bisect results lost | - | - | NOT STARTED | WS-FIX | 12-08 | coord47/workers_51_92.md |
| C47-TRI-01 | Triage unmerged lanes lane/c41..c46 (~75): integrate, SUPERSEDED or re-brief | - | - | BLOCKED | Amr | 12-07 23:00 | BLOCKED: sub-session 3518174583375252 (WS-TRIAGE 47.1) refused on its first message by the Opus 5.5 safety classifier: "API Error: Opus 5.5's safeguards flagged this session ... Details: [cyber]", message id msg_bdrk_r6tjihpbbmhebhm7mhsw7q4pymmetqdtg5rambhc7zkyz77oekqq. Not retried on another model (hard limit 5). Needs Amr. |
| C47-TRI-02 | Triage unmerged scratch/* (23) incl. w02-security, w63-600 verdicts | - | - | BLOCKED | Amr | 12-07 23:00 | BLOCKED: sub-session 3518174583375252 (WS-TRIAGE 47.1) refused on its first message by the Opus 5.5 safety classifier: "API Error: Opus 5.5's safeguards flagged this session ... Details: [cyber]", message id msg_bdrk_r6tjihpbbmhebhm7mhsw7q4pymmetqdtg5rambhc7zkyz77oekqq. Not retried on another model (hard limit 5). Needs Amr. |
| C47-TRI-03 | Report-only branches (w06, w07-09, w12, w13, w30, w67-74, c46-grantff): turn findings into ledger edits | - | - | NOT STARTED | WS-LEDGER | 12-08 | same |
| C47-TRI-04 | Older unmerged prefixes wip (92), rc7 (58), v15 (41), fix (25), rc12-14, misc: merged / superseded / orphan-with-value | - | - | BLOCKED | Amr | 12-08 | BLOCKED: sub-session 3518174583375252 (WS-TRIAGE 47.1) refused on its first message by the Opus 5.5 safety classifier: "API Error: Opus 5.5's safeguards flagged this session ... Details: [cyber]", message id msg_bdrk_r6tjihpbbmhebhm7mhsw7q4pymmetqdtg5rambhc7zkyz77oekqq. Not retried on another model (hard limit 5). Needs Amr. |
| C47-LED-01 | Re-derive state of every REQ row (962) from git + reports; working copy; publish + --check on integration | - | - | NOT STARTED | WS-LEDGER | 12-08 | public ledger 0dfe1a59 is stale |
| C47-LED-02 | Split open REQ rows (~503) into disjoint builder briefs, newest REQ-780..830 first | scratch/c44-swarm | - | NOT STARTED | WS-LEDGER | 12-08 | - |
| D-C47-03 | Decision: serverless refuses TCP to 127.0.0.1/::1 (netprobe 566636538649222: bind 0.0.0.0 + connect eth0 IP = 200, loopback = refused). Runner sets INSPIRE_TEST_HOST to the host IPv4 (repo knob sync Q-C22-5, testHost.js "serverless CI sets INSPIRE_TEST_HOST"). Tests that hardcode loopback run on an ephemeral classic job cluster per Amr REQ-761-c27 (cap 16 x D8ds_v5 single node) | - | - | DONE | c47 | - | loopdiag2 615704601920659 |
| C47-CI-01 | ci.yml PY_DEPS lacks jsonschema (a05_value_schema_test imports it); runner adds it; repo pin to add on a lane | - | - | NOT STARTED | WS-FIX | 12-08 | python_16 run 1080942354951122 |
| C47-CI-02 | Leak scan: ops copy release/tools/leak_scan.py (11-13) is stale vs the repo secret LEAK_SCAN_PY; results advisory until Amr provides the current scanner | - | - | BLOCKED | Amr | - | checks run 1080942354951122: synthetic fixtures + Isaac trailer flagged; one 15-digit number 612373375743302 in a backend test to review |
| C47-CI-03 | Embed check: app_shell app.js built on serverless differs from the embedded copy on integ28 (stale embed or build env) | lane/c46_integ28 | b1f0c4d0 | NOT STARTED | c47 | 12-07 21:00 | checks run 1080942354951122 |
| C47-OPS-01 | Job 25266857853401 (generated MVP job) emailed Amr on failure: cleared | - | - | DONE | c47 | - | jobs get: email_notifications {} |
| C47-OPS-02 | Job 1056620571045164 (generated MVP job) unpaused daily 06:00 UTC: paused | - | - | DONE | c47 | - | jobs get: PAUSED |
| C47-OPS-03 | Check whether Inspire's MVP job generator subscribes the creator to failure email (product bug vs rule 7) | - | - | NOT STARTED | WS-FIX | 12-08 | job 25266857853401 |
| C47-OPS-04 | Archive coordinators 43-46 and 58 old workers | - | - | DONE | c47 | - | sys_session_update archived=true |
| C47-OPS-05 | Point swarm/COORDINATOR and W_SETUP at c47 (same-host builders, nproc-1) | scratch/c44-swarm | 657772f1 | DONE | c47 | 12-07 18:30 | - |
| D-C47-01 | Decision: main moves only after full serverless suite + walks green on my-uae (this prompt is Amr's acceptance rule); marking a release latest stays with Amr | - | - | DONE | c47 | - | prompt §0.1 vs CLAUDE.md §1 |
| D-C47-02 | Decision: sub-sessions get their workstream header + common notes + a pointer to coord47/PROMPT.md (verbatim copy of the coordinator prompt, binding) instead of the 15k-char prompt pasted into each message, to keep coordinator context for coordination | - | - | DONE | c47 | - | coord47/ws_headers/ |
