# Coordinator 47 -> 49 handoff: move to Arclets (2026-12-08 ~08:20Z)

Amr's instruction (2026-12-08, verbatim): "you are now on arclets, I want you to recover all the work form previous agents, find all the branches that has work, and continue all the reamining work". Earlier (2026-12-08 ~05:40Z): "lots of subsessions are hanged, terinate all and restart".

## What happened overnight
- Coordinator 48 (3518174583376095) took over at 22:10Z, built integ31 (`lane/c47_integ31` = 10c97ed1, regen of 0f5884c5 = integ30 + 30 lane commits) and submitted full CI 586265393472617; its last entries are in coord47/state.md (23:30Z) and coord47/ledger.md (a02dea7 "integ32 queue, REDO-01/04 built").
- ~00:00-08:00Z the old Arca host ran out of memory (MemAvailable 0.3 GB, load 600): ~140 concurrent `git repack --cruft` from auto-gc of the shared inspire clone (8,123 pack files) plus Semunity suites. Sessions hung. On Amr's order every Inspire session was archived (c48, LEDGER, DEPLOYWALK, FIX, FIX-B, PROMPTS, CUJ-A/B/C, TRIAGE). integ31's CI ran during the outage: 119 of 126 task attempts FAILED, INTERNAL_ERROR: treat as not run.
- Lost with the old host (never pushed): coordinator 48's Amr scripts `grant_app_read_metadata.sh` and `grant_upg_seed.sh` (+ README_FOR_AMR.md) under ~/c47/scripts. Rebuild them from the ledger rows (CUJ-C F02 READ METADATA for App SP 2b2934d4-dc9f-4b87-9444-27cc4b82cc01 on inspire_kinds_rc7.c47_walk; UPG-01 seed: CAN_MANAGE on App inspire-c47-upg for walk SP 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f, or CAN_RUN on folder 3043451910924308). Verify the right UC privilege names before writing them; put them in coord47/scripts/ (in git).
- 0 active Inspire/c47/c48 runs on my-uae at 08:15Z.

## Where all the work is (GitHub is the only source of truth)
- inspire `lane/c47_*` (~55 lanes pushed 12-07/08: fix, req, cuj, walk, scale, b6/b7, ops03, req101/125/166/450/640, walkb1/b3, cujA_runcheck403 newest 03:02Z), `lane/c47_integ29..31`, `rescue/c47/*` (13 work-in-progress snapshots from the old host; fold any snapshot newer than its lane into the lane), `tmp/c47_req_129_break` (a deliberate break branch: do not merge).
- inspire-ops `state/coord47` (ledger.md, state.md, PROMPT.md, handoff.md = previous handoff with lane list and decisions, RESCUE.md, ci/, heartbeat.py, scripts/, ws_headers/), and 27 workstream branches `state/c47-*` (results files coord47/ws/*.md: deploywalk, fix, fixb, prompts, cuj-a/b/c and their builder sub-branches, ledger, triage).
- Rescue checkpoint loop lived on the old host; restart an equivalent here (coord47/rescue_checkpoint.sh, edit paths if needed).

## Arclet rules that change how to run (from /etc/claude-code/CLAUDE.md on this Arclet)
- This is the orchestrator Arclet (`amr-arclets`, 8 cores, 61 GB). Only Git state of the main checkout survives stop/start; clones and worktrees under ~ do not: push everything, often. It restarts at /etc/arclet/ORCHESTRATOR_RESTART_DEADLINE_UTC (2026-12-13 01:20Z); keep state in git.
- Run builds, tests and other heavy work on worker Arclets: `arclet new`, run an agent there with `arclet ssh --quiet <name> zmx run <session> -d isaac --claude`, drive it with zmx (bracketed paste, then a lone carriage return), `arclet extend <name>` while in use, `arclet stop <name>` when done. Suite CI, walks and builds still go to Databricks serverless on my-uae (coord47/ci/submit_ci.py; runner facts in handoff.md).
- Set `git config gc.auto 0` and `maintenance.auto false` in every clone you create (the cause of the old host's outage).
- Egress is firewalled: npm/pip through the internal proxies (go/registry-access); a blocked hostname becomes a request for Amr, never a workaround.

## Next actions
1. Re-run full CI of lane/c47_integ31 10c97ed1 on serverless (quiet box now) and get a real failure list.
2. Inventory every lane/c47_* and rescue/c47/* not yet in integ31 (git cherry / patch-id), with its ledger row and last reported verdict; queue the green ones for integ32 (c48's queue is in ledger.md).
3. Rebuild the two lost Amr scripts (above) and the README_FOR_AMR list; post them to Amr.
4. Restart the workstreams as worker Arclets (one workstream per worker, same headers coord47/ws_headers/*.md, base = integ31), each with 7 builders, all heavy runs on serverless.
5. Install integ31 (or integ32) on inspire-rc2g-uae via coord47/walk/install_sha.py (state/c47-deploywalk) and re-walk every CUJ (catalogs: cuj_a 44, cuj_b 23, cuj_c 24).
6. Hourly heartbeat (coord47/heartbeat.py) to Amr; rollover at 70% context or $300.
