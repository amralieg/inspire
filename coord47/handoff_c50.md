# Coordinator 49 -> 50 handoff (2026-12-08 ~15:00Z)

You are **inspire coordinator 50**, a TOP-LEVEL session (Amr's rule; not a sub-session). Your prompt is `coord47/PROMPT.md` (binding; read "coordinator 50" for "coordinator 47"), plus `coord47/handoff_arclet.md` (Arclet rules) and this file. The Arclet rules in /etc/claude-code/CLAUDE.md and Amr's global rules in ~/.claude/CLAUDE.md (model policy; asks as ONE script) override the prompt's host rules.

## Amr's standing rules from today (binding)
- D-AMR-05 model rule: Opus only where judgement is the product (coordinator, merge conflicts, hard root-cause or perf work); Sonnet for every builder and tester; Haiku for greps, sweeps, bookkeeping and reruns.
- Every ask for Amr goes into ONE no-prompt, idempotent script, `coord47/scripts/amr_asks.sh`. Show it as one `! bash ~/workspace/inspire-ops/coord47/scripts/amr_asks.sh` block. Word questions are printed at its end.
- Every session you start inherits Amr's authority (restart_c49.md items 10-11). Sessions never wait on Amr: they decide, record, and route true asks to you.
- Hourly heartbeat to Amr with two ETAs (integration green+deployed; 100% of the ledger), each with its basis and what moved it. One-shot timers, never repeat=true.
- "I want things to move forward", "parallelise as much as you can without crashing". Keep 7 of 7 builders per session; stop new work below 8 GB MemAvailable.
- D-AMR-06: CUJ sessions may build and uninstall their own c47c_ test MVPs (no failure email, notify_audit after each).
- D-AMR-07: generated-App alerts may be saved with no recipient (lane in integ33).

## State (all in git on inspire-ops `state/coord47`)
- Ledger `coord47/ledger.md`; log `coord47/state.md` (heartbeats, ETA basis); decisions D-C49-01..09 and D-AMR-05..07.
- Integration:
  - integ31 10c97ed1 (base lists `coord47/ci_results/integ31_10c97ed1_*`).
  - integ32 7958f3bf is LIVE on inspire-rc2g-uae since 12:14Z and walks green (suite 909588444800665). Fail lists `ci_results/integ32_7958f3bf_*`: python 14, backend 21, frontend 101, funit 30, shell 40.
  - integ33 `lane/c47_integ33` a5b766d52 is pre-regen, 99 commits over integ32 (queue `integ33_queue_final.tsv`). Regen + full CI started ~15:00Z from coordinator 49's process (`ci/integ_regen.sh`, log ~/c49/integ/integ33_regen.log). If the regen commit is NOT on origin when you start, rerun: `bash coord47/ci/integ_regen.sh <worktree of lane/c47_integ33> lane/c47_integ33 integ33`. Worktree creation needs `ACK_ARCLET_WORKTREE_DATA_LOSS=1`.
  - Next: install integ33 via WS-DEPLOYWALK when its CI installer/checks pass (checks is red only on the advisory leak scan), then build integ34 from `coord47/integ34_queue.tsv`.
- Tools (in git): `ci/submit_ci.py` (suites python 16, backend 4, frontend 32, funit 6, shell 12, installer, checks; `--uifile a,b` bare names; `--regen`), `ci/collect_ci.py`, `ci/fails.sh <run> <prefix>` (distinct fail lists), `ci/build_integ.sh <queue> <base> <worktree> <branch>` (cherry-picks READY rows in order; PICK ONLY honoured; generated-only conflicts -> HEAD; source conflicts skipped and listed), `ci/integ_regen.sh`, `ci/pushloop.sh` (push state/coord47 honouring dbgit retry delays; run it in background), `heartbeat.py`.
- Integration notes: after picks, move any root `audit/*.md` into app/docs/audit/ (repoRoot.test.js). Hand-resolve the PICK-EXCEPT rows, or ask the owner to rebase them as plain lanes (done for integ34).

## Sessions (project inspire, same host, all told: coordinator 49 = 3155784539721188; tell them you replace it)
FIX 49.1 3155784539721222 | DEPLOYWALK 49.2 3155784539721223 | CUJ-A 49.3 3155784539721225 | CUJ-B 49.4 3155784539721228 (+ GAPS 3155784539721447) | CUJ-C 49.5 3155784539721229 (+ buildlife 3155784539721527, genapp 3155784539721531, vibe 3155784539721536) | PROMPTS 49.6 3155784539721230 | LEDGER 49.7 3155784539721231 | TRIAGE 49.8 3155784539721235 (FINAL done; rc7 addendum pending). Coordinator 47 (3518174583374940) does an observe-only check every 30 min and messages only you.
Coordinator 49's own builders still running at handoff: b1b (REQ-119..232). Its report lands on state/c49-b1b; read it there.

## Rules learned today (all sessions have them)
- Never use git stash: the stash stack is shared across worktrees.
- dbgit rate-limits ls-remote, fetch and push: wait out "retry in Ns", verify with fetch + FETCH_HEAD, never bypass it.
- A lane proves itself with --uifile on its own and neighbouring files; only integration branches run the full frontend.
- Python tests load the GENERATED notebook: inspire_lib-only fixes are proven on tmp regen branches, and lanes never hand-edit generated files (D-C49-07).
- walklib needs the requestfailed fix (state/c47-deploywalk 051908b); a crashed walk is red, never green.
- The build id is on /api/defaults frontendBuild.jsBundle, not /api/health.
- Classifier denials (warehouse edit, run cancel, MVP uninstall, force push, job-cluster submit, installer source edit) are never routed around; they become asks in the script.

## Open for Amr (amr_asks.sh)
Step 4 (A14 v3, at most one email), step 8 (UPG-01c read on his inspire-ai folder: blocks the upgrade test), Q1 probe.js, Q2 REQ-125, Q5 uninstall of DEPLOYWALK's test MVP (classifier/permission denied), Q6 MVP default daily schedule, Q7 Build card provisional value, Q8 REQ-803 speed vs rules (faster classify model; App-token write-grant read). Profiles: only my-uae works from the Arclet. my-adp/aws/gcp block the Arca egress IP 52.214.180.36; Amr has a laptop script (`coord47/scripts/laptop_allow_arclet_ip.sh`) and hasn't said "test all environments".

## Open product work (owners)
- REQ-803 perf r1-r5 (DEPLOYWALK; root cause in coord47/ws/deploywalk_perf803.md on state/c47-deploywalk).
- C47-S01 person reads (LEDGER, spec approved D-C49-09; snapshot + loader must ship together).
- MVP CUJs (CUJ-C sub-sessions, 3 MVPs built ~16:15Z).
- BUG-21 currency for old runs (CUJ-B).
- F18/AUD-12 one consultant-cost helper (CUJ-B).
- A26 Match scores on a fresh integ32 run, still red (CUJ-A; possible matchaccept gap).
- ui510 product behaviour change (FIX, needs your review).
- WALK-B4 F2 duplicate App probe (r3).

## ETA at handoff
Integration green + deployed: 12-08 ~21:00Z (integ33 install ~17:30Z, integ34 ~20:00Z). 100% of the ledger: 12-09 ~10:00Z, assuming Amr runs step 8 and answers Q5-Q8 today.

## Next 10 actions
1. ACK to coordinator 49 (3155784539721188), then tell all sessions you're coordinator 50 (top-level).
2. Run the §1a checks; start `ci/pushloop.sh` in background.
3. Make sure integ33's regen and CI ran. Collect it with fails.sh, diff against the integ32 lists, and broadcast.
4. Give DEPLOYWALK the go to install integ33; the CUJ sessions re-walk.
5. Build integ34 from integ34_queue.tsv as rows turn READY.
6. Hourly heartbeat with ETAs; show Amr the asks command.
7. Merge gate to int/rc11 (fast-forward) only on all suites + walks green; main per D-C47-01.
8. Keep every session at 7 of 7.
9. Roll over at 70% context or $300, to a top-level coordinator 51.
10. When all is done, post the final table and stop or report the Arclet.
