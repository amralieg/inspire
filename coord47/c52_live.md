# c52 live state (read after every compaction). Coordinator 52 = 1190979589462321 (opus-5-5), only Inspire coordinator since 2026-12-09 05:59Z. Clone ~/c52/ops (state/coord47). Rules: coord47/ws_headers/token_rules.md (INS-AMR-07..13). Builder header: coord47/ws_headers/builder_c52.md.
## DEV branch: origin/dev = 4207fb20d (integ39) since 22:38Z (D-C52-21). DONE = on dev (INS-AMR-24). Merge each INSTALL-OK integ to dev myself; main only after Amr's RC review.
## Goal
integration green + deployed on inspire-rc2g-uae, merged to main (PROMPT hard limit 1); every ledger row DONE/BLOCKED. Heartbeat every 30 min as a TABLE (INS-AMR-22); every HOUR also PushNotification to Amr (INS-AMR-18). Full autonomy for decisions (INS-AMR-16). MAIN: NOT automatic: install the RC, send Amr the App link + review list, merge only after his OK (INS-AMR-20 supersedes INS-AMR-17). Runs task: max 6 live builders.
## Now (06:05Z)
- LIVE: integ36 3b6f3c27f since 05:43Z (jsBundle index-UT3-Q2xg.js). Walk suite green except docs M0203_view AMBER. Fallback integ35 fa9790650.
- integ42 BUILT 3da65aeae (integ41 + goldens + F23).
- integ41 BUILT 86bd65a96 (integ40 + 5 lanes).
- integ40 BUILT 64af76b7b (full CI pending b57 x86 runner).
- integ39 4207fb2 LIVE since ~16:45Z (deployment 01f1f3ea764710faa6726af297b553a7, jsBundle index-DPw5YV5K.js). Fallback integ36 3b6f3c27f. integ37 WORSE (D-C52-03); integ38 840fe48f7 NO-INSTALL (D-C52-08); integ36 stays LIVE. integ39 = integ38 + prov0 + F20 + k04 3d593c551 (includes fe 63e98a5fb) + failclosed 505e8fd8d (busy = flaky, D-C52-10). Build after b26 runner.
- integ38 queue: lane/c47_i37_fe_wizard_opener_inert 6247d17f6; lane/c47_i37_l6a be92fb0c7; lane/c47_i37_money_half 343ea8e13; + fixes from wave 1.
- Blockers to main: Q12 (Amr), CI reds after integ37.
## Builders (Sonnet, <= 12, waves <= 6)
| slot | task | branch | started | status |
|---|---|---|---|---|
| b1 | integ37 CI verdict | state/c52-integ37ci 45d97ea | 06:08Z | DONE WORSE -> D-C52-03 |
| b9 | req478 python timeout | lane/c47_i38_req478 | 06:32Z | old flake -> D-C52-04 helper speed-up (resumed 06:40Z) |
| b10 | funit D2/D3/D4 + REQ-628 | lane/c47_i38_funit_d2 a18d4784e | 06:32Z | DONE: money_half cures D2-D4; REQ-628 READY38 (D-C52-06) |
| b11 | RC11K3-K12-04 step bar | lane/c47_i38_k12 59b26b420 | 06:32Z | REJECTED gate-evading (D-C52-05) -> Q13 Amr |
| b12 | aarch64 Load groups + RC7W-W1a-07 + REQ-806 | - | 06:32Z | DONE 3 FLAKE (watch in integ38 CI) |
| b13 | BUILD integ38 | lane/c47_integ38 840fe48f7 | 06:4xZ | PARTIAL: 13 picks, BUG-21 red 77432946173802; full CI 366937827540248 -> b20 |
| b22 | A14 app vs person (read-only) | - | 08:59Z | DONE: listing lag + fail-open probe -> a14 v7, FND-C52-02 |
| b23 | FND-C52-02 fail-closed | lane/c47_i39_failclosed 505e8fd8d | 09:1xZ | DONE READY39 (red 1021130991143673 -> green 367110180007635) |
| b21 | prepare integ39 | - | - | NOT STARTED: dispatch refused by classifier (D-C52-07) |
| b20 | integ38 CI verdict | state/c52-integ38 cc3462a | 08:1xZ | DONE NO-INSTALL (D-C52-08) |
| b29 | FND-C52-01 docs loading | lane/c47_i40_docs_loading 3893fba26 | 11:0xZ | READY40 (red 790985141530584 reason unquoted -> green 496793661522389) |
| b30 | F20 follow-ups | lane/c47_i40_siblings2 792c4e371 | 11:0xZ | PARTIAL: green python 586802761697591; red pending (integ40 brief) |
| b28 | BUILD integ39 | lane/c47_integ39 4207fb20d | 10:3xZ | DONE: UI 24/24 (68503010518613); full CI waits b26 |
| b24 | shell busy-state x2 | - | 09:1xZ | DONE no cause: load timing (D-C52-10) |
| b25 | frontend aarch64 9 reds | lane/c47_i39_fe 63e98a5fb | 09:0xZ | READY39 (BUG-21 sessions-map regression fixed; 4 FLAKE); K04 -> b27 |
| b27 | RC11K5-K04-01 locator (D-C52-09) | lane/c47_i39_k04 3d593c551 | 09:4xZ | DONE READY39 (green 1013298730566288, 14/14) |
| b26 | runner force aarch64 | state/c52-runner-arch 9c44aac | 09:1xZ | PARTIAL: chained rerolls, 28/28 aarch64 in proof; load (goto timeouts at 10) |
| b31 | integ39 full CI | state/c52-integ39 c33cba6 | 11:2xZ | INCONCLUSIVE: 217/300 EXCLUDED (chaining bug); no NEW real reds in what ran |
| b55 | integ39 install verdict | - | 15:3xZ | DONE INSTALL-OK (D-C52-12) |
| b60 | Word page 33 | lane/c47_i40_word_fill 918fe7fc5 | 16:1xZ | DONE READY40 (Word tests green) |
| b65 | BUILD integ40 | lane/c47_integ40 64af76b7b | 16:5xZ | DONE build+regen; by-name partial (old runner) -> full CI |
| b61 | merge runners | state/c52-runner 537e2b63d | 16:1xZ | DONE: one runner |
| b62 | funit timing | lane/c47_i40_funit_speed fc8b61f39 | 16:3xZ | REQ-806 5.5x faster; both = shard contention -> runner: timing files serial |
| b59 | INSTALL integ39 | state/c52-deploywalk cc9173a | 15:4xZ | DONE: integ39 LIVE, 138/138, Discover OK |
| b63 | CUJ-B on integ39 | state/c52-cuj-b d065f74 | 16:4xZ | DONE 19/3/1: B12 PASS live; B07, B05/B10 Kinds latency, D06 |
| b73 | B07 + runWorker gap | lane/c47_i41_bug21b 40a96e5c6 | 17:3xZ | PARTIAL: (A)+(B) real; red -> Amr step 12 (D-C52-13) |
| b74 | Kinds latency | lane/c47_i41_kinds_speed 89b0c0c30 | 17:3xZ | READY41 (~2 s saved); model calls dominate -> Q15 after b82 |
| b82 | live case-plan timing | - | 18:3xZ | DONE: cold 56 s, 48 s in 3 model calls -> Q15 |
| b75 | D06 PPTX money | lane/c47_i41_pptx_money 6e2608b86 | 17:3xZ | READY41 (weak red: import failure); queue agentPptx parseMoney ja/ar |
| b64 | CUJ-C rebuild + INS-AMR-04 | state/c52-cuj-c3 b14aa83 | 16:4xZ | DONE: F20 PASS, C17 PASS, INS-AMR-04 FAIL -> F23 |
| b84 | F23 | lane/c47_i42_f23 8be63b1fa | 19:2xZ | READY42 (red -> green UI + backend) |
| b86 | shell 2 new reds | lane/c47_i43_shell 1a50f8463 | 19:3xZ | DONE READY43 |
| b87 | integ40 frontend/python reruns | - | 19:3xZ | DONE: 5 REAL-NEW -> b94 |
| b94 | 5 frontend regressions | lane/c47_i43_fe_regress b53276edd | 20:2xZ | DONE READY43 |
| b99 | integ43 RC build + full CI | lane/c47_integ43 d8bedd2f2 | 20:4xZ | DONE NO-INSTALL (tint x7) -> D-C52-25 |
| b116 | value tint | lane/c47_i44_tint c7bdc8405 | 23:1xZ | DONE READY44 (8/8 PASS) |
| b88 | Q12 b + D-C47-06 fix | lane/c47_i43_q12b 937f365e6 | 20:0xZ | DONE READY43 (25/25) |
| b89 | Q13 a + Q14 a | lane/c47_i43_q13q14 a9a8c6924 | 20:0xZ | DONE READY43 (3 PASS by name) |
| b90 | Q15 a effort | lane/c47_i43_q15 48689a44f | 20:0xZ | DONE READY43 (red -> green) |
| b91 | Q11 rename | lane/c47_i43_rename 6dec4e999 | 20:0xZ | DONE READY43 |
| A2/b95 | RUN-1/2 page | lane/c47_runs_a2 9db6b3fe7 | 20:3xZ | DONE READY (red 4 -> green 4) |
| A1/b92 | RUN-1/2 backend + cost | lane/c47_runs_a1 07c75ba10c | 20:2xZ | DONE READY |
| b109 | Runs integration | lane/c47_runs_int d601f6709 | 23:0xZ | DONE READY (46 PASS) |
| A3/b93 | RUN-3 pane | lane/c47_runs_a3 f0539dd5c | 20:2xZ | DONE READY (8 PASS) |
| b96 | coverage map | state/c52-coverage ea86a9eac | 20:5xZ | DONE (F 138/282/11/56, B 70/71/4/85) |
| b97 | untested features batch 1 | lane/c47_i43_untested 50c85b4ef | 20:5xZ | DONE 7 green, 0 bugs |
| b98 | untested bugs batch 1 | lane/c47_i43_untested_bugs 62062a13c | 21:0xZ | DONE 8 green, 0 reopen |
| A4/b101 | Runs six-cell walk script | state/c52-runs-walk 416e6b9f9 | 21:5xZ | DONE (dry: RUN-4 PASS, RUN-1..3 not installed) |
| b102 | untested bugs batch 2 | lane/c47_i44_untested_bugs2 81cc51f7b | 21:5xZ | DONE: INS-AMR-02 REOPEN -> b107 |
| b107 | INS-AMR-02 UTC | lane/c47_i44_amr02 e1cb460a1 | 22:3xZ | DONE READY44 |
| b103 | 4 old frontend reds | - | 21:5xZ | DONE: 2 locator (REQ-594m), 2 flake, +1 dark contrast |
| b112 | REQ-594m + dark contrast | lane/c47_i44_594m 9904f99d6 | 23:1xZ | DONE READY44 |
| b118 | integ44 RC | lane/c47_integ44 803d8b702 | 23:5xZ | DONE NO-INSTALL (4 lane-vs-test reds) -> D-C52-29 |
| b132 | integ44 4 reds fix | lane/c47_i45_fix44 3a75456d1 | 02:14Z | DONE READY45 CI 512505879669454 |
| b133 | integ45 RC | lane/c47_integ45 fd8623446 | 05:2xZ | NO-INSTALL D-C52-31 (zip budget, REQ-488, O06 test) |
| b148 | zip fit | lane/c47_i46_zipfit abe0312a3 | 09:0xZ | READY46 (zip 8.62 MB) |
| b163 | REQ-313 guarded font fetch | lane/c47_i46_zipfit2 cf75a9ca5 | 09:19Z | READY46 (CI 357119032956830 6/6) |
| b164 | integ46 PREP | lane/c47_integ46 571cd7e81 | 09:53Z | PREPPED2, waits GO (v120 + REQ-313) |
| b165 | walk retries (filters, docs, Genie, currency) | state/c52-cov-walk-retry | 09:25Z | running |
| b149 | integ45 REQ-488 + O06 | lane/c47_i46_fix45 baf656c39 | 06:4xZ | READY46 |
| b157 | CUJ-C walk harness | state/c52-cuj-c4 5b3e326 | 09:3xZ | PARTIAL C07/C08 PASS |
| b166 | C12 re-walk + phone landing | state/c52-cuj-c4 c2be876 | 09:4xZ | PARTIAL: landing intended; C12 not walked |
| b167 | F09 red + REQ-231/512b/361 | lane/c47_i46_ambers | 09:39Z | running |
| b168 | locked schema shows Accessible | - | 09:39Z | DONE: FIXTURE, D-C52-36, Q16 |
| b100 | untested features batch 2 | lane/c47_i44_untested2 54434b308 | 21:3xZ | DONE (1 new, 7 already covered, 2 skipped) |
| b105 | untested features batch 3 | lane/c47_i44_untested3 | 22:18Z | running |
| b104 | coverage map v2 | state/c52-coverage 8b1ff51ba | 22:0xZ | DONE F 141/305/8/33, B 71/98/3/58 |
| b106 | walk 30 tested-only features | state/c52-cov-walk c17186082 | 22:2xZ | DONE 19 PASS / 8 AMBER / 2 NR / 1 FAIL (REQ-576) |
| b110 | REQ-576 | - | 22:5xZ | DONE: decided conflict -> D-C52-23 (walk fix only) |
| b111 | RUN-3b run cost | lane/c47_runs_cost 9d74b1362 | 23:0xZ | DONE READY (D-C52-26 defaults) |
| b108 | dev-based counts | state/c52-devcounts 5b9cb4e | 22:3xZ | DONE: F 393/487, B 126/230 on dev |
| b113 | triage not-done rows | state/c52-devcounts 9f94042 | 23:0xZ | DONE: built on dev F461/487 B215/230; 1 to build (O06), 6 on lanes, 34 process |
| b105 | untested features batch 3 | lane/c47_i44_untested3 fc521ee4b | 22:0xZ | DONE 10 already covered (retagged) |
| b114 | walk batch 2 | state/c52-cov-walk e0e2ae7 | 23:0xZ | DONE 33 PASS / 14 AMBER / 0 FAIL |
| b115 | walk batch 3 | state/c52-cov-walk 8fa09d5 | 23:2xZ | DONE 33 PASS / 13 AMBER / 6 NR / 0 FAIL |
| b117 | O06 | lane/c47_i44_o06 ca18f3e15 | 02:0xZ | DONE READY45 (resources == settings.agent.models) |
| b119 | walk batch 4 | state/c52-cov-walk 668dd85 | 00:0xZ | DONE 22 PASS / 27 AMBER / 1 NR / 0 FAIL |
| b120 | walk bugs batch a | state/c52-cov-walk-bugs dda5f279f | 00:2xZ | DONE 18 PASS / 8 AMBER / 14 NR / 0 reopen |
| b121 | walk fixtures | state/c52-cov-walk bd4b600 | 00:51Z | DONE fixtures.json |
| b134 | build/App bug walks | state/c52-cov-walk-app 238acc0 | 03:1xZ | DONE P5 F2 NW32 |
| b136 | REQ-285/057 Reopen | lane/c47_i46_reopen 0caa58e1a | 04:4xZ | PARTIAL: REQ-057 test proof in integ46 CI |
| b137 | walk shard 0 | state/c52-cov-walk-s0 22cdbf4 | 06:2xZ | PARTIAL P7 F1 NW37 |
| b156 | s0 wizard+docs | state/c52-cov-walk-s0b 12083e4 | 09:1xZ | PARTIAL P3 A1 NW5 |
| b138 | walk shard 1 | state/c52-cov-walk-s1 87785fe59 | 05:4xZ | PARTIAL P5 F0 NW53 (19 harness) |
| b150 | s1 wizard+value re-walk | state/c52-cov-walk-s1b d373a3d | 08:1xZ | DONE P3 F1 NW15 |
| b161 | REQ-387 | lane/c47_i46_req387 25d301720 | 09:4xZ | READY46 |
| b169 | domains/propose retry | lane/c47_i46_propose | 09:46Z | running |
| b139 | walk shard 2 | state/c52-cov-walk-s2 0daee4b | 06:1xZ | DONE P8 F1 NW50 |
| b140 | rebuild fixture + BUILD rows | state/c52-cov-walk-build 2541ad6 | 06:0xZ | DONE P1 F1(+F1 publish) NW24 |
| b152 | rebuild REQ-062 | lane/c47_i46_rebuild 3e2bc0f28 | 08:5xZ | READY46 (F1 not a bug) |
| b162 | Lakebase warning + v2 side-App card wording | lane/c47_i46_wording | 09:00Z | running |
| b153 | REQ-611 wording | lane/c47_i46_req611 8ec0bba55 | 07:1xZ | READY46 |
| b154 | PDF speed r1 | lane/c47_i46_pdfperf 38f5f3849 | 07:4xZ | PARTIAL (RC7C 120.2 s) |
| b160 | PDF speed r2 | lane/c47_i46_pdfperf 422706efd | 09:19Z | READY46 RC7C 120->29 s, 3.986 MB (14 KB margin) |
| b155 | fixture c52fx_C | state/c52-cov-walk-fx2 eec6dc1 | 09:1xZ | DONE (who calculated B: unknown) |
| b141 | Classify all-technical | lane/c47_i46_classify 961585583 | 05:0xZ | READY46 CI 397738740455836 |
| b142 | REQ-765 | integ44 612238916 | 04:2xZ | DONE ALREADY-FIXED (A26 re-walk after install) |
| b145 | aarch64 timing reds | - | 05:5xZ | PARTIAL (API err): C36 runner-fixed; PDF perf queued; v120 hang -> b151 |
| b151 | v120 shard | - | 07:0xZ | BLOCKED: test-helper quadratic, not a hang |
| b159 | v120 test helper memoize | lane/c47_i46_v120 | 07:26Z | running |
| b146 | Match failure triage | - | 06:5xZ | DONE ALREADY-FIXED 8d295c2cf |
| b158 | stale running plan row | lane/c47_i46_matchb 18bad9a58 | 08:2xZ | READY46 |
| b147 | A32 states | state/c52-cuj-a32 1cc54c3 | 06:1xZ | DONE harness only |
| b143 | CUJ-C fixes | lane/c47_i46_cujc a5d670111 | 06:1xZ | READY46 C06; others harness/fixed |
| b144 | untested batch 5 | lane/c47_i46_untested5 cfa9651f5 | 09:3xZ | READY46 retags; F25/B38 left |
| b135 | cov AMBER re-walk | state/c52-cov-walk-amber 05da765 | 09:3xZ | DONE ~P35 F1 |
| b122 | untested features batch 4 | lane/c47_i45_untested4 0cf3e2388 | 01:0xZ | DONE 3 new, 16 covered; O06 red on base (fixed by o06 lane) |
| b123 | untested bugs batch 3 | lane/c47_i45_untested_bugs3 010ff93fb | 00:5xZ | DONE 1 new, 13 covered, 0 reopen |
| b127 | BUG-14b font subset | lane/c47_i45_bug14b 5046fdaf6 | 01:4xZ | READY45 partial (ar/he/ja; +1.8 MB; notices TODO) |
| b124 | runner3 | state/c52-runner3 dc6f191ba | 00:5xZ | PARTIAL: names + serial ok; RC7C-C-01 120 s -> b125 |
| b125 | PDF slowdown | - | 01:0xZ | DONE not a regression (pod) |
| b126 | bugs walk batch b | state/c52-cov-walk-bugs 08d4e58 | 01:3xZ | DONE 2 PASS / 8 AMBER / 48 NR / 0 reopen |
| b128 | generated docs bugs | state/c52-cov-walk-bugs 89077b7 | 01:4xZ | DONE 4 PASS / 3 FAIL (BUG-15 known, fix not live) |
| b129 | BUG-14b remaining scripts + notices | lane/c47_i45_bug14b2 e74859f50 | 01:52Z | DONE READY45 CI 763011880550807 -> b133 |
| b130 | repo ledger | lane/c47_i45_ledger 3c957c565 | 02:1xZ | DONE (--check ok) |
| b131 | BUG-15 docs | lane/c47_i45_bug15docs d4d147dbe | - | DONE 02:16Z test-only, CI 807780382567872 16/16 |
| b85 | BUILD integ42 | lane/c47_integ42 3da65aeae | 19:3xZ | DONE (targeted 5/5, goldens + F23 PASS) |
| b56 | aud01d ValueGoldens | lane/c47_i40_aud01d 0643527d2 | 15:3xZ | DONE READY40 0643527d2 |
| b57 | x86 runner | state/c52-runner-x86 ca62742 | - | stopped: merged in runner2 |
| b58 | A26 + A32 | lane/c47_i40_match 8a2e13227 | 15:3xZ | A26 PRODUCT READY40; A32 harness fix (runs.mjs polls) |
| b66 | integ40 full CI | state/c52-integ40 67d7dd9 | - | DONE NO-INSTALL (D-C52-15) |
| b67 | C06 | lane/c47_i41_c06 DROPPED | 17:1xZ | DONE: not a defect (D-C52-14, REQ-506); walk fix queued |
| b68 | C07 + C08 | - | 17:1xZ | DONE no code: stale App shell + set-aside page; re-walk after b64 |
| b69 | C12 + C09-C11 | state/c52-cuj-c2 b72f6adbc | 17:1xZ | C12 harness (already fixed); C09-C11 walk fix |
| b72 | runner timing serial | state/c52-runner-timing 5add2696c | 17:1xZ | DONE mixed: busy/REQ-806/C38 green; C36 683 ms + c28Crisp 121 s still red |
| b70 | Match job failure | - | 17:1xZ | DONE: old SnapshotSpark ArrowInvalid; fixed in integ39+ |
| b76 | A25/A26 on integ39 | state/c52-cuj-a2 26e9119 | 17:3xZ | DONE: Match works live; A26 no score box on Review (queue) |
| b71 | walk waits + Measure | state/c52-cuj-a 335123fc7 | 17:1xZ | DONE: A32/A31 polls; Measure = shard load (green alone 8 s) |
| b77 | A26 score box | lane/c47_i41_matchscore 749e1afda | 18:1xZ | READY41 (local red/green; CI in integ41) |
| b78 | C06 walk selector | state/c52-cuj-c2 589fd72 | 18:1xZ | DONE (3 more .mark-t b reads to fix later) |
| b79 | C36 merge | lane/c47_i41_c36merge 7145a0e22 | 18:1xZ | READY41 (merge cost ~4x less local) |
| b81 | agentPptx parseMoney | lane/c47_i41_agentpptx b1f51ba3f | 18:1xZ | READY41 (red ja/fr -> green) |
| b83 | BUILD integ41 | lane/c47_integ41 86bd65a96 | 18:4xZ | DONE; goldens x2 red -> b56 |
| b56r | goldens on integ41 | lane/c47_i42_goldens fc28c742d | 18:5xZ | DONE READY42 (all attributed to G14) |
| b33 | integ40 prep | lane/c47_integ40 196f6ac7e (regen e11ce7d61) | 14:3xZ | DONE: siblings2 red 665899379831946; docs test added by c52 |
| b34 | shell old reds | - | 14:3xZ | DONE: 13 Q12 + 2 timing, no defect |
| b50 | A24 stack capture | state/c52-walk-stack b9294ddc6 | 15:1xZ | DONE: capture + mapper; suspect MatchUseCasesStep.jsx:32 (hypothesis) |
| b53 | rows 7/9/15/16/24 | - | 15:2xZ | DONE all ALREADY-IN |
| b48 | PROBE-AMR-1..3 | - | 15:0xZ | DONE ALREADY-IN (green 243348218975890 40/40) |
| b51 | rows 22+25 GAPS | lane/c47_i40_gaps 479af5f28 | 15:0xZ | READY40 (G15, G14, G18); rest ALREADY-IN |
| b47 | Q12 (a) prep | - | 15:0xZ | BLOCKED: (a) breaks green decided tests -> Q12 recommends (b) |
| b35 | frontend T-593-D6-01 + V1 | lane/c47_i40_fe2 e01f77f3a | 14:3xZ | T-593 READY40; V1 -> Q14 Amr |
| b36 | c28Crisp Chromium stall | state/c52-runner-crisp 4bc489c | 14:3xZ | DONE: Chromium files one at a time; c28Crisp all pass |
| b37 | soffice in-pod fix | state/c52-runner-soffice2 a0ecb0cb | 14:3xZ | DONE: soffice works; REQ-566 real FAIL (22/47 pages <75%) |
| b54 | Word fill | lane/c47_i40_word_fill 8e830e09b | - | stopped; run 147748988020130 pending (c52 collects) |
| b38 | CUJ-A re-walks integ36 | state/c52-cuj-a d798bfc0 | 14:3xZ | DONE: A24 no repro x3; A26 FAIL (Match run stuck 11 h); A32 FAIL x3 open |
| b40 | CUJ-B re-walk | state/c52-cuj-b 3751c83 | 14:3xZ | DONE 19/23 (B07, B12 fixed in integ39; B05 harness wait; D06 AMBER BUG-15 PPTX money) |
| b41 | backend timing | lane/c47_i40_be_timing 1b4a17a04 | 14:3xZ | READY40 (2 faster, REQ-791 noise) |
| b42 | CUJ-C C01-C22 (integ36) | state/c52-cuj-c2 742ed7b | 14:3xZ | DONE: FAIL C06/C07/C08/C12 (app_shell), C09-C11 harness?; re-walk after b64 rebuild |
| b43 | deploy walk suite + install plan | state/c52-deploywalk 99660879f | 14:4xZ | DONE: 138/138 incl docs 41/41; install plan written |
| b52 | REQ-803 r1-r5 | lane/c47_i40_req803 dd1a71fff | 15:1xZ | r1-r5 ALREADY-IN; r5b READY40 |
| b39 | A14 grant-loop trace | state/c52-a14fix 2ca4106f5 (merged) | 14:4xZ | DONE: Jobs retry; 3 emails sent; D-C52-11 |
| b45 | F22 one-by-one seen | - | 14:5xZ | DONE ALREADY-IN (bbd008061) |
| b46 | REQ-AUD-01d | lane/c47_i40_aud01d 038a5e7ec | 14:5xZ | FE ALREADY-IN; BE ported, BE tests NOT run (--uifile overrides --only) |
| b44 | A14 retries + Check Access Now | lane/c47_i40_checkaccess cf021d9a5; state/c52-cuj-a14 4d143de5a | 14:5xZ | DONE READY40 (REQ-828 product fix) |
| b32 | integ39 CI rerun | - | - | DONE: chaining fixed; NO-INSTALL pending aarch64 reruns (b55) |
| b17 | runner soffice + poppler | state/c52-runner-soffice 2535f6d5 | 06:52Z | PARTIAL: soffice UNO bootstrap abort; next = local strace (queued) |
| b14 | Word 75%-full + one-section-heading | - | 06:52Z | BLOCKED: runner lacks soffice -> b17 |
| b16 | walker fixes D03 + M0203 | state/c52-walkfix f4b0939 | 06:52Z | DONE (reviewed); walks on integ38 use it |
| b15 | C36-W1a-01 + a3 DPI | - | 06:5xZ | DONE 2 FLAKE; watch c28Crisp funit_6of6 Chromium stall (a1, RC7C-C-01) |
| b2 | B12 provisional $0 header | lane/c47_i38_prov0 b8dc44e32 | 06:08Z | PARTIAL: green 614954341615530, red proof pending (probe d819fb575, classifier cap) -> integ39 brief |
| b3 | BUG-21 B07 old-run currency | lane/c47_i38_bug21 3ad37ed1f | 06:08Z | PARTIAL: unproven (classifier denied funit submits over cap); proof in integ38 brief; gap runWorker valueBulkRun.jsx:16 |
| b4 (stopped) | C17 phone header 2 rows REQ-145 | lane/c47_i38_c17_header d30c5b792 | 06:08Z | READY38 (red 139596286665618 -> green 344044649216691; confirm pass line in integ38 CI) |
| b5 | CUJ-C INS-AMR-04 + C23 walk on integ36 | state/c52-cuj-c ec8044396 | 06:08Z | DONE: INS-AMR-04 NOT VERIFIED (F21 live), C23 FAIL (F20 siblings=[]) |
| b18 | F21 set-aside page | - | 07:1xZ | DONE no defect: stale damage; rebuild AI006UC006 on next CUJ-C walk (after integ38 install) |
| b19 | F20 siblings=[] on shared App | lane/c47_i39_f20 4b2540bf6 | 07:1xZ | READY39 (red 348766315201776 -> green 272632637522733); follow-ups: baked fallback exclusion, siblings SELECT grant |
| b8 | docs M0203_view AMBER | - | 06:36Z | DONE WALKER-FIX: journey_docs.mjs viewOne waitFor 30 s (next walk); FND-C52-01 |
| b7 | A24 React #185 REQ-763 | lane/c47_i38_a24_r185 f9a1a9dea5 | 06:22Z | BLOCKED no repro -> D-C52-02; guard test to integ38 |
| b6 | D03 PPTX whereToStart (story_all5) | - | 06:08Z | DONE ALREADY-IN e2abc1926 -> D-C52-01 (walker fix + re-walk on integ37) |
## Spend
c51 final $59.8 (archived). c52 start $0 at 06:00Z. Daily budget $300 (INS-AMR-12).
## integ38 brief must include: funit fail-first pair for BUG-21 (285298170 red, 3ad37ed1f green on currencySelect.test.mjs); D-C52-01 walker fix; journey_docs.mjs viewOne waitFor fix (b8); pick guard test f9a1a9dea5 (A24); pick C17 d30c5b792 (check REQ-145 test passes by name). CUJ-A re-walk: A24 x3 laptop/light with console capture (D-C52-02).
## Old reds: Word REQ-566/574 = runner soffice aborts at UNO bootstrap (b17 PARTIAL; next local strace, low priority). (C36-W1a-01, a3 = FLAKE per b15; c28Crisp Chromium stall a1/RC7C-C-01 = infra, investigate if it persists in integ38.)
## integ40 brief: + funit_speed fc8b61f39; + match 8a2e13227; + gaps 479af5f28 (run RunsPage, Start/Results header ui files); + req803 r5b dd1a71fff (scale walk after install); + be_timing 1b4a17a04; + aud01d 0643527d2 (proven by name); + checkaccess cf021d9a5; + fe2 e01f77f3a (run c46SlideWords, w83SlideWordsSweep, c44ExecSummary); docs_loading 3893fba26 (show c52DocsLoading by name); siblings2 792c4e371 only after a test-only red on a regen branch (2 new v261 tests).
## Runs task lanes: A1 backend (b92), A3 pane (b93), A2 page (next slot), A4 tests+6-cell walk (after A1-A3).
## integ45 queue: untested4 0cf3e2388 + untested_bugs3 010ff93fb, ledger 3c957c565 (run repoLedger + ledger gate tests), bug14b 5046fdaf6 (+ THIRD_PARTY_NOTICES OFL entry), o06 ca18f3e15 (+ runs_int d601f6709 if not in integ44), untested4/bugs3 lanes, runner3.
## integ43 queue: fe_regress (b94), shell 1a50f8463, q12b (b88), q13q14 (b89), q15 (b90), rename (b91).
## integ41 queue: kinds_speed 89b0c0c30, c36merge 7145a0e22, matchscore 749e1afda, bug21b 40a96e5c6 (green in integ41 CI), kinds_speed (b74), agentpptx b1f51ba3f (includes pptx_money 6e2608b86; run doc money files by name), snap_types (b76), funit_speed done in 40.
## integ39 brief must include: F20 4b2540bf6 (regen); req478 1702e7a46 if not in integ38; F21 + F20 lanes; walk SP /logz 403 (finding); prov0 red proof (--uifile req609Kinds.ui.test.mjs on d819fb575, then delete probe branch) + RunHeader/showHeader ui neighbours; then pick prov0 b8dc44e32.
## After integ38 install: CUJ-C walk = rebuild AI006UC006 into inspire-c47c-run1-commerce + walk #ai006uc006 + /genie (INS-AMR-04), C23 after F20 fix, C01-C22.
## Runner: use origin/state/c52-runner3 dc6f191ba (runner2 + serial queue + python names; --regen and --only refused together). Merge plan: arch2 (b32) <- soffice2 (b37) + combo (b49) + crisp (b36) + results-dir collision fix; then state/coord47.
## Queue after spend hold: after next install: re-run coord47/walk/cov_docs/cov_walk_docs.mjs (BUG-15 ar/ja/fr PPTX+DOCX+fr PDF); after b121 fixture MVP: generated-App + build walk for 31 build/App bugs + generated PDF/PPTX inspection rows; AFTER integ44 live: fixture builder (1 test MVP build, locked-catalog fixture, fresh Discover test session) + re-walk all cov AMBERs; BUILD REQ-C47-CUJ-C-O06 (serving_endpoint App resource, inspire_lib.py:30213); tests REQ-501 installer re-run path, REQ-593g-2 PPTX notes half; C36-W1a-01 'merge took 683 ms' vs 300 serial on aarch64 (real?); c28Crisp a1/RC7C-C-01 121 s timeouts again with timing runner; A26 Review page score box missing (API has inspire_match_score; REQ-765); CUJ-C C06 walk: title from [data-switcher] .switch-t b, drop centring (D-C52-14); after b64 (use state/c52-cuj-c2 b72f6adbc scripts, --session 1796675406462621738, owner identity for C10/C11 if available): re-walk CUJ-C C06-C12 on the rebuilt App (state/c52-cuj-c2 scripts), then fix app_shell C06 phone tour/help/Ask, C07 phone chart, C08 REQ-044 tables, C12 REQ-019 asset link; runner: run timing-budget funit files serially (w63Scale600, c37bDomains, others with ms budgets); Match job run 419897328132141 failed RUN_EXECUTION_ERROR (why?); A32 runs.mjs poll fix; D06 PPTX money notation in ar/ja/fr (BUG-15, check integ39 has it); B05 walk wait 30 s -> 60 s; A26 stuck Match session 1796784887482771462 (product?); A32 deferral states (run_deferred/queued_on_busy/do_not_run); A31 harness wait.
## Next wave (when slots free, then integ38 build)
CUJ-A walk re-runs (A26, A34/A38 session 1796584222333405664, A21/A22, A31/A32, A37); merge state/c51-runner-fonts after integ37 proof; format.js:73-75 rounding waits Q12; integ38 build after b1 verdict.

## integ46 queue: base integ45 fd8623446 + zipfit (incl bug14b2) + fix45 ... (05:09Z): reopen 0caa58e1a (prove 'REQ-057: a status-only'), bug14b2 e74859f50 if not in integ45, + classify 961585583 + cujc a5d670111 + b143/b144/b145/b146/b147 READY46 lanes.

## Queue next free slot: Lakebase warning placeholder 'a data value' (after b152 locates it); PDF export perf (pngIndexed.js decode+pako level 9; c28Crisp a1 80.6 s, RC7C-C-01 108.6 s vs 120 s on aarch64; profile on CI first, keep 4 MB cap). Fresh un-valued fixture (c52fx_B got calculated 16/16 by someone).
| b171 | PDF size margin (row filter) | lane/c47_i46_pdfsize | 10:14Z | running |
| b172 | untested features batch 6 | lane/c47_i46_untested6 | 10:14Z | running |
| b173 | untested bugs batch 4 | lane/c47_i46_untested_bugs4 | 10:14Z | running |
| b174 | walk guard: un-valued fixture | state/c52-walkguard | 10:14Z | running |
