# Coordinator 51 -> 52 handoff (written 2026-12-09 ~05:05Z; rollover once c51's running builders have reported)

You are **inspire coordinator 52**, the ONLY Inspire coordinator session (Amr's TOKEN SPEND RULES, coord47/ws_headers/token_rules.md, INS-AMR-07..12; Amr raised the builder limit to 12 with INS-AMR-13). Read, in order: coord47/PROMPT.md (binding; read "coordinator 52"), coord47/handoff_arclet.md, coord47/handoff_c50.md (standing rules), THIS file, coord47/c51_live.md (live state: builders, queues), coord47/state.md tail 60, ledger rows D-C51-01..19 and INS-AMR-07..13 in coord47/ledger.md. Builder rules: coord47/ws_headers/builder_c51.md (give every builder this file).

## How to work (learned today)
- Builders = Agent-tool subagents (type builder, model sonnet), <= 12, waves <= 6. Haiku only for read-only lookups. One task per brief, with a serverless submit cap (2-3). Builders report once.
- 30-min heartbeat via a one-shot sys_timer_set, re-armed each time. Five lines first (Features done/total, Bugs done/total, Live agents, ETA, Escalations) + a spend line. Append to coord47/state.md and push. Use `date -u` for stamps.
- The safety classifier refuses: test-expectation edits that loosen or change decided tests (shell rounding tests -> Q12), gate-evading code (v120 audit), heavy repeated submit_ci use, ambiguous shell commands (rm checks). Never route around it; record BLOCKED and route to Amr via coord47/scripts/amr_asks.sh (shown as ONE `! bash ~/c51/ops/coord47/scripts/amr_asks.sh` block, or the path of your own clone).
- CI runner: inspire-ops origin/state/c51-runner-fonts (submit_ci.py --max-parallel 10 --rerolls 6). x86_64 pods re-roll to aarch64. The workspace is shared with Semunity (contention). Not yet merged into state/coord47: merge it after integ37 proves it.
- Review every test retarget: it must name the new value exactly (no either-or), cite a decision id, and quote old/new assertions.

## State at handoff
- LIVE on inspire-rc2g-uae: integ36 3b6f3c27f since ~05:40Z (jsBundle index-UT3-Q2xg.js). Discover works again (A23 run 311086753954477 SUCCESS). Walk suite green except docs M0203_view AMBER (no View button). Details: state/c51-deploywalk 5af203e. The CUJ-A walk gate ~/c49/cuj_a/gate/slots is frozen at 0 (stale): reset it or bypass it for your own walks.
- integ36 = lane/c47_integ36 regen 3b6f3c27f: CI 415594477667211 python 0, backend 1 (timing), installer 0, frontend 221 (mostly the modal-inert cause fixed in impl_fix), lists coord47/ci_results/integ36_3b6f3c27f_*.
- integ37 = lane/c47_integ37 regen e7dfee273e, full CI run 1031906054162486 (submitted by b53, which was stopped at the handover; collect it yourself with ci/collect_ci.py + fails.sh logic, cherry-pick log /tmp/c51_b53_cp.log). On integ36: S01 v2 (lane/c47_s01_v2_i37 8d518a6da + d3f9bb9e7 cast), impl_fix 14d2e9e18 (incl. i32tests f27aaa71d), sh_src d69899214, fu_retarget 314d0c43e, BUG-15 bundle (1920d2aeb, 9824be03f, cc053e311), fe_old_five 091796163, emptyplan_i37 ac1ed3bde. Its CI decides the merge gate.
- integ38 queue: lane/c47_i37_fe_wizard_opener_inert 6247d17f6 (A06 test helpers), lane/c47_i37_l6a be92fb0c7, lane/c47_i37_money_half 343ea8e13 (D-C51-19 + attributed pins; replaces the held req526_repin and c47_i37_pins), and walk re-runs (A26 score, A34/A38 pinned to session 1796584222333405664, A21/A22 token refresh, A31/A32 fixtures, A37 locator, A24 with the unminified stack).
- Merge gate to main (hard limit 1: full suite green on the deployed app). Blockers: Q12 (Amr: rates 1 decimal vs whole numbers; ~11 shell tests + kpi.test.mjs:33; agents may not edit them), and the remaining CI reds after integ37.
- Open for Amr (amr_asks.sh): steps 4a+4 A14 v5 (BROWSE on catalog inspire_kinds_rc7 during the run; leftover schema inspire_kinds_rc7.c47a_a14 is dropped first), Q10, Q11, Q12. Step 9 UPG-04c GRANTED 03:10Z.
- CUJ walks on integ35: A 31/44 (state/c51-cuj-a 71cf1f1b); B 17/23 (state/c51-cuj-b 54ce3965f; product FAILs to fix: B07 BUG-21 old-run currency, B12 provisional \$0 header (reopen prov0, lanes 7c70261bb/8d3f50b22 on 023122672), D03 PPTX story whereToStart (recheck story_all5), D06 = BUG-15 in integ37); C 3/24 + 18 NOT-RUN (state/c51-cuj-c 6146c666b: INS-AMR-04 NOT VERIFIED (harness race at the build step: wait 60 s for 'All Good, Build it Now' in cujc_setup31.mjs, then build ONE c47c MVP on integ36+ and walk the use case page + /genie); C17 phone header 2 rows (REQ-145, product); C23 = F20, now live in integ36: re-walk). Old: C and C (b26, incl. INS-AMR-04 MVP) still running at handoff.
- Counts (strict rule, WS-LEDGER heartbeat_counts.py on state/c47-ledger): Features 13/487, Bugs 4/230. They move at the main merge.

## Next 10 actions
1. ACK to coordinator 47 (3518174583374940) with one line; you replace c51 (3155784539724930).
2. Confirm integ36 is live and that Discover passes Setup (b51 result); if not, reinstall integ35 and record it.
3. Collect integ37's CI (b53 report or the runs list); compare it with integ33/integ36.
4. If integ37 is no worse than integ36 -> install integ37, walk suite, CUJ re-walks (one builder per letter, with the fixes above).
5. Build integ38 from the integ38 queue + fixes for integ37's real reds.
6. Merge state/c51-runner-fonts into state/coord47 after proof.
7. App shell compact rounding (format.js:73-75 toFixed) -> fix with Q12's answer.
8. Keep up to 12 builders busy; spend line every heartbeat.
9. Merge gate to int/rc11 then main only on all suites + walks green (PROMPT §4, hard limit 1).
10. Roll over at a large context or $300 per session.
