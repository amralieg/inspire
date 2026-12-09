# c51 live state (read after every compaction). Coordinator 51 = 3155784539724930 (opus-5-5), only Inspire coordinator. Rules: coord47/ws_headers/token_rules.md (INS-AMR-07..12).
## Goal
integration green + deployed on inspire-rc2g-uae, merged to main; every ledger row DONE/BLOCKED. Heartbeat every 30 min (one-shot timer re-armed), five lines + spend line.
## Now (21:00Z; WS sessions all drained + archived 20:17-20:24Z)
- Live app: integ35 fa979065072a since 01:05Z (jsBundle index-Bs6rDVRf.js); fallback integ33 023122672.
- integ34 lane/c47_integ34 eecda3bc5: CI 1106588443016679 364 distinct reds (frontend 267 = test page never fires "load": uiSupport.mjs:334 openUi page.goto timeout). Installer rerun 863256990324713 SUCCESS. Install HELD (D-C51-01). Lists ci_results/integ34_eecda3bc5_*.
- WS sessions DRAINING (drain_c51.md 5093774): each appends `## c51 drain` to coord47/ws/<ws>.md on state/c47-<ws>, then archives itself. FIX 3155784539724960, DEPLOYWALK ...959, CUJ-A ...961, CUJ-B ...962, CUJ-C ...966, PROMPTS ...967, LEDGER ...969.
## Builders (max 12 per Amr INS-AMR-13, waves <= 6, Sonnet)
| slot | task | branch | started | status |
|---|---|---|---|---|
| b1 | integ34 frontend break | - | 20:38Z | DONE 20:55Z: not code, x86_64 runner shards (23/24 red); aarch64 green |
| b2 | runner page-load | state/c51-runner-x86 7b302ca | 20:57Z | PARTIAL: cause = shard CONCURRENCY/contention, not arch (aarch64 shards red too when ~28 concurrent); added arch/goto_timeouts/infra flags |
| b11 | PDF size | lane/c47_i35_pdfsize f19c6a057 | 22:40Z | DONE READY35 (3.93 MB, margin 1.7%) |
| b13 | UNREAD-5 rc7 | - | 23:15Z | DONE: all SUPERSEDED (D-C51-05) |
| b14 | other GAPS lanes | - | 23:25Z | DONE: all ALREADY-IN integ34 |
| b15 | UI510 review | - | 23:35Z | DONE -> D-C51-06 |
| b16 | UI510 scroll | lane/c47_i35_ui510_scroll bbf16464d | 23:45Z | DONE READY36 (D-C51-07) |
| b18 | Review reds | - | 23:35Z | WRONG: also red on aarch64 (b19) -> b20 |
| b19 | runner fonts + x86 reroll | state/c51-runner-fonts | 23:40Z | PARTIAL: fonts not cause; reroll (--rerolls) partly proven; frontend proof submit classifier-denied |
| b12 | REQ-821 coords | lane/c47_i35_req821_coords 896250ed0 | 22:40Z | DONE -> integ36 with check (D-C51-09) |
| b10 | --max-parallel | state/c51-runner-x86 0b916e287 | 21:40Z | DONE PARTIAL: cap does not cure x86 slowness (run 776162152784773); 14 real reds list ci_results/b10_cap10_*_real_reds.txt |
| b3 | integ35 READY list | state/c51-integ35 c31c354 | 21:00Z | DONE: 31 READY35, 0 NOT-READY |
| b4 | BUG-24 run-value cap | lane/c47_cujb_gaps_runtotal_i34 5daffb2b2 | 21:00Z | DONE READY35: red 601523647020800 -> green 47672052659135; UI 1087029952586648 SUCCESS; prov0 DROPPED (verify B12 on next walk) |
| b9 | integ34 backend reds | 6 lanes lane/c47_i35_be_* | 21:35Z | DONE: combined backend 4/4 green 155477298619500 |
| b21 | NOTIFY-01 audit | - | 00:05Z | DONE: 0 subscribers |
| b20 | 14 aarch64 frontend reds + 2 Review | - | 00:10Z | DONE PARTIAL: none integ34-caused; 5 old reds also on integ33 (D-C51-10) |
| b17 | BUILD integ35 + regen + full CI | lane/c47_integ35 regen fa9790650 | 23:10Z | CI 265917170378183 running; installer SUCCESS |
| b23 | install integ35 + walk suite | state/c51-deploywalk 3d4aef1 | 01:05Z | DONE: integ35 LIVE, walks green |
| b28 | integ35 backend reds | lane/c47_req803_r4_i36 03ec37494; be_snapshot 4b6700447 (to S01 v2) | 01:30Z | DONE |
| b30 | BUILD integ36 (revert S01 + 5 lanes) + regen + CI | lane/c47_integ36 | 02:15Z | running |
| b31 | integ35 funit 15 new | lane/c47_i37_fu_* | 02:55Z | running |
| b32 | integ35 shell 39 new | lane/c47_i37_sh_* | 02:55Z | running |
| b33 | integ35 frontend 69 candidates | lane/c47_i37_fe_* | 02:55Z | running |
| b34 | 5 old uifile reds (Review 9 controls/214px, Start 69 words, B-06, FullWidth) | lane/c47_i37_fe_old_* | 02:55Z | running |
| b35 | i32tests lane rebase | lane/c47_i32tests_i37 | 02:55Z | running |
| b36 | D-WSP-01 re-pin | - | 02:55Z | BLOCKED: bug15leak not in integ35 |
| b37 | BUG-15 leak onto integ35 + D-WSP-01 re-pin | lane/c47_bug15leak_i37, lane/c47_i37_req526_repin | 03:00Z | running |
| b24 | CUJ-A 44 re-walk on integ35 | state/c51-cuj-a | 01:20Z | running |
| b25 | CUJ-B 23 re-walk on integ35 | state/c51-cuj-b | 01:20Z | running |
| b26 | CUJ-C 24 re-walk + INS-AMR-04 MVP | state/c51-cuj-c | 01:20Z | running |
| b5 | F20 switcher siblings | siblings 95f255efe | 21:00Z | running |
| b6 | F18/AUD-12 helper | lane/c47_cujb_gaps_effort_i34 4fbef68f8 | 21:00Z | DONE READY35 (D-C51-04) |
| b7 | REQ-803 r1 rework | lane/c49_req803_r1_35 deb621bbc | 21:00Z | DONE READY35: red 798922458380691 -> green 518400500492014 (4 R1 tests); r2/r3 already in integ34; r4 untested vs r1 |
| b8 | GAPS rebases REQ-488/768/489/G18 -> _i34 | lane/c47_*_i34 | 21:10Z | running |
## integ36 queue (after integ35): REVERT S01 picks (9b0feaf94 + S01 snapshot lane) per D-C51-14; lane/c51_cujc_f20_siblings 2c28cf0a4 (regen); lane/c47_cujb_gaps_effort_i35 0cf0c79e5; lane/c47_i35_ui510_scroll bbf16464d; b8 GAPS ; lane/c47_i35_req821_coords 896250ed0 (check pageFailure.test)
## integ37 queue (on integ36 3b6f3c27f): lane/c47_s01_v2_i37 00c573798 (src 8d518a6da) + d3f9bb9e7 (bigint cast, from lane/c47_s01_v2); lane/c47_i37_fu_retarget 314d0c43e; lane/c47_bug15leak_i37 1920d2aeb + lane/c47_i37_ar_overflow 9824be03f + lane/c47_i37_ja_zero cc053e311 + b46 pins (review); lane/c47_i37_fe_old_five (b43); lane/c47_i37_sh_src d69899214; b33 fe lanes; lane/c47_i32tests_i37 f27aaa71d; lane/c47_i37_impl_fix 14d2e9e18 (includes i32tests); lane/c47_i37_a24_loop (b49); lane/c47_emptyplan_i37 (b50); req526 re-pin HELD (D-C51-16)
## integ38 queue: lane/c47_i37_fe_wizard_opener_inert 6247d17f6; lane/c47_i37_l6a be92fb0c7; lane/c47_i37_money_half 343ea8e13 (D-C51-19 + attributed pins, reviewed OK); A26/A34/A38 walk re-runs
## Queue (next builders, in order)
0. CUJ-A follow-ups: A24 React #185 REQ-763 typed; A40 502 domains/propose; walk re-runs: A34/A38 pin session 1796584222333405664, A21/A22 (token refresh per batch), A31/A32 fixtures, A37 locator, A26 score rerun.
1. integ34 install NO-GO for now (D-C51-02): backend has 17 real new reds (b9), and 6 aarch64 frontend shards also failed in rerun 625313594171235 (frontend/backend/shell/funit): if aarch64 shards green -> GO install integ34 (builder, DEPLOYWALK scripts install_sha.py on state/c47-deploywalk) + CUJ re-walks.
2. Full queue: coord47/c51_queue.md (28 rows from the 7 drain sections). Next slots in order: install integ34 (on rerun verdict) -> CUJ re-walks A/B/C (one builder per letter, walks on serverless) -> INS-AMR-04/F21 verify live -> BUG-22/21 verify -> A26 -> WALK-B4 -> REQ-488/768/489 GAPS rebases -> PDF size -> rest.
## Spend
c51 $2.5 at 20:20Z. Daily budget DEFAULT $300 (INS-AMR-12).
