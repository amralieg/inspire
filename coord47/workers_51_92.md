# Inspire workers 51-92: final reports vs git

Git checked 2026-12-07 after `git fetch`. "rc11" = origin/int/rc11 (head 0f8e61c3, 05:32Z). "integ28" = origin/lane/c46_integ28 (head b1f0c4d0, 05:49Z; NOT an ancestor of rc11). "Yes" = branch named in a squash subject. Git SHA = origin branch head; it equals the reported SHA unless noted.
Method note: histories were read with a tail of 6-10 items (not 50) because 50 items x 42 sessions was too large; the reports sit in the last items. For 87 and 90 a 50-item tail was read.

| Worker | Session id | Topic | Branch | Last pushed SHA (git) | Reported SHA | Verdict | In int/rc11 or integ28? | Unpushed/lost work | Notes |
|---|---|---|---|---|---|---|---|---|---|
| 51 | 3518174583371181 | PRIORITY | scratch/w51-priority | 6ce49a5b (01:46Z) | 6ce49a5b | PARTIAL | rc11 yes, integ28 yes | none | REQ-594j priority echo match fixed; not confirmed as cause of the 180-use-case run; score formula unchanged |
| 52 | 3518174583371182 | MVPCOUNT | scratch/w52-mvpcount | fc78f076 (01:48Z) | fc78f07 | DONE | rc11 yes, integ28 yes | none | REQ-594j n_mvps counts latest build status (ready, ready_with_warnings, building) |
| 53 | 3518174583371183 | VALUEDUP | scratch/w53-valuedup | f0ad31ff (01:45Z) | f0ad31ff | DONE | rc11 yes, integ28 yes | none | ownPlan requires matching use_case_id; v1.6.0 upgrade check clean (always set id); w88 later refined id-less rule |
| 54 | 3518174583371184 | COUNTUP | scratch/w54-countup | 70d5209b (01:44Z) | 70d5209b | DONE | rc11 yes, integ28 yes | none | Count-up skipped on hidden tab; commit cites no REQ id (brief had none) |
| 55 | 3518174583371185 | CONCURRENCY | scratch/w55-concurrency | bb0e48fa (01:48Z) | bb0e48fa | DONE | rc11 yes, integ28 yes | none | REQ-806 two-tab/two-person tests only; no app defect found |
| 56 | 3518174583371186 | MOBILE | scratch/w56-mobile | 2f908c02 (01:53Z) | 2f908c02 | DONE | rc11 yes, integ28 yes | none | REQ-806 390px fit, CSS only, 24px tap targets, new w56Narrow test |
| 57 | 3518174583371187 | RTL | scratch/w57-rtl | 09e16193 (01:49Z) | 09e16193 | DONE | rc11 yes, integ28 yes | none | REQ-806 html dir/lang from tour language, logical CSS, chart mirroring |
| 58 | 3518174583371188 | INJECTION | scratch/w58-injection | 06272e6c (01:47Z) | 06272e6c | DONE | rc11 yes, integ28 yes | none | REQ-806 catalog metadata clipped and marked untrusted in prompts; notebooks regen at merge |
| 59 | 3518174583371189 | DEPS | scratch/w59-deps | f45573ca (01:45Z) | f45573ca | DONE | rc11 yes, integ28 yes | none | Backend advisories fixed (adm-zip, multer, proxy-addr...); pptxgenjs/image-size high left (not reachable) |
| 60 | 3518174583371190 | RESUME | scratch/w60-resume | 7bb8ca30 (01:56Z) | 7bb8ca30 | DONE | rc11 yes, integ28 yes | none | REQ-806 empty resume no longer wipes earlier use cases; notebooks not regenerated; SIGKILLed plan row needs reaper (see w78) |
| 61 | 3518174583371191 | INSTALL | scratch/w61-install | 69bf5b7c (01:46Z) | 69bf5b7c | DONE | rc11 yes, integ28 yes | none | REQ-806 installer overwrites agent files in place; migration tests added |
| 62 | 3518174583371192 | RECONCILE | scratch/w62-reconcile | 52c429dd (01:44Z) | 52c429dd | DONE | rc11 yes, integ28 yes | none | REQ-806 PDF/PPTX/XLSX agree; no source bug; test only (mutation-checked) |
| 63 | 3518174583371193 | SCALE600 | scratch/w63-600 | 2efb248e (02:52Z) | 2efb248e | DONE | rc11 via w82 merge (tests present), integ28 via w82 | none | REQ-806 600-row Review light rows and planRuns O(n^2) fix; branch not named in squash but merged into w82 |
| 64 | 3518174583371194 | BROWSERS | scratch/w64-browsers | 884a0c17 (01:55Z) | 884a0c17 | PARTIAL | rc11 yes, integ28 yes | none | INSPIRE_UI_ENGINE switch; Firefox and 200% zoom green; WebKit BLOCKED (browser download); Value dialog zoom uncovered |
| 65 | 3518174583371195 | A11Y | scratch/w65b-a11y (earlier scratch/w65-a11y also exists) | fc7a9c01 (01:58Z) | fc7a9c01 | DONE | rc11 yes, integ28 yes | none | Colour-only signals fixed in ValueCharts; stray "PLACEHOLDER" message sent first, then corrected |
| 66 | 3518174583371196 | SIGNIN | scratch/w66-signin | 95064f26 (01:56Z) | 95064f26 | DONE | rc11 yes, integ28 yes | none | REQ-E2E-01 one shared 401 recovery (fetchRenewing) for all reads |
| 67 | 3518174583371198 | LEDGER0 | scratch/w67b-ledger | eeab444b (01:55Z) | eeab444b | PARTIAL | rc11 yes, integ28 yes | REQ-125 not built (conflicts with labelAvailable test) | REQ-180 and REQ-149 built; notebooks need regen at merge |
| 68 | 3518174583371199 | LEDGER1 | scratch/w68b-ledger | a7997755 (02:03Z) | a79977559 | DONE | rc11 yes, integ28 yes | none | REQ-313, 326 (test only), 260, 441 built, one commit each |
| 69 | 3518174583371200 | LEDGER2 | scratch/w69-ledger | 9ff4465a (02:33Z) | 9ff4465a | PARTIAL | NO (not in rc11 or integ28) | none (audit file only) | Audit only, 41 rows, built nothing; audit/W69_rows.md only on the branch; REQ-450/488/478/483 need owner or live |
| 70 | 3518174583371201 | LEDGER3 | scratch/w70-ledger | 7253b72c (01:47Z) | 7253b72cd | PARTIAL | NO (not in rc11 or integ28) | none (audit file only) | Audit only, 40 rows; REQ-593d/593e gap (later built by w77); REQ-587 MAX_RUNNING=1 vs 2 needs decision |
| 71 | 3518174583371202 | LEDGER4 | scratch/w71d-aud04 (also w71-ledger, w71b-consultant, w71c-ledger) | f85374f9 (02:00Z) | f85374f92 | DONE | rc11 yes, integ28 yes | none | REQ-AUD-04 access note re-checked on every wizard step after Data |
| 72 | 3518174583371203 | LEDGER5 | scratch/w72-ledger | 11e174ec (01:46Z) | 11e174ec | PARTIAL | rc11 yes, integ28 yes | none | Audit 41 rows; built REQ-646 only; REQ-640 2-line fix blocked by req608Lane8 test; 640/648/658/664/666 partial |
| 73 | 3518174583371204 | LEDGER6 | scratch/w73-ledger | dfd64882 (01:45Z) | dfd64882 | PARTIAL | NO (not in rc11 or integ28) | none (audit file only) | Static audit 37 rows, built nothing; REQ-800 NOT MET (needs workspace); 766, 793, 755 need live |
| 74 | 3518174583371205 | LEDGER7 | scratch/w74-ledger | 1414e5b5 (01:48Z) | 1414e5b55 | PARTIAL | rc11 yes, integ28 yes | none | Audit 37 rows; built 2 of 6: REQ-826, REQ-801; REQ-807, AUD-06, AUD-08, AUD-14 NOT MET |
| 75 | 3518174583371234 | RUNS648 | scratch/w75-runs648 | 57c8067c (01:58Z) | 57c8067c | DONE | rc11 yes, integ28 yes | none | REQ-648 Active/Deferred tabs; 7 existing tests (d6bRunsPage, r8RunsQueue) now fail, not edited |
| 76 | 3518174583371235 | FILTERS658 | scratch/w76-658 | a7aea6ea (01:58Z) | a7aea6ea | DONE | rc11 yes, integ28 yes | none | REQ-658 "Advanced" label; REQ-700-c27 signal_column_gaps; notebooks not committed |
| 77 | 3518174583371236 | HANDOFF593 | scratch/w77-593de | 7e2313da (01:57Z) | 7e2313da | DONE | rc11 yes, integ28 yes | none | REQ-593d/593e readable-tables hand-off (20_readable_tables); notebooks and bundle regenerated |
| 78 | 3518174583371244 | REAPER | scratch/w78-reaper | 63dd16e3 (02:02Z) | 63dd16e3 | DONE | rc11 yes, integ28 yes | none | REQ-806 FR-5 killed run settled at list read; failure reason stored |
| 79 | 3518174583371517 | TWOJOBS | scratch/w79-two | b4a15a6e (03:05Z) | b4a15a6e | DONE | rc11 yes, integ28 yes | none | REQ-587b subtitle "Up to 2 runs"; c38d02RunsEmpty test now contradicts, unedited |
| 80 | 3518174583371518 | DISCLAIM | scratch/w80-disclaim | 2ef4c89b (03:12Z) | 2ef4c89b | DONE | rc11 yes, integ28 yes | none | REQ-594m three disclaimers (PPTX, Word/design, dashboard); 4 decided tests plus 1 bundle test now fail |
| 81 | 3518174583371519 | GRANTS | scratch/w81-grants | 536641e8 (03:08Z) | 536641e8 | DONE | rc11 yes, integ28 yes | statements path not widened (stated) | REQ-408b schema widening kept, per-owner POST split dropped per coordinator review |
| 82 | 3518174583371520 | CRAWL | scratch/w82-crawl | a513bb5c (03:03Z) | a513bb5c | DONE | rc11 yes, integ28 yes | none | REQ-E2E-02 Review list capped at 8 calls, wizard 20 s load timeout; includes w63 merge |
| 83 | 3518174583371980 | WORDS60 | scratch/w83b-words (earlier scratch/w83-words) | 0ae4cf28 (05:35Z) | 0ae4cf28 | DONE | integ28 yes; rc11 NO (w83 first version in rc11, w83b not) | none | REQ-593 D1/D6 no ellipsis cuts; 6 c25/c26 tests still fail identically on base |
| 84 | 3518174583371981 | VALUEWIZ | scratch/w84-valuewiz | 8e74f41d (05:09Z) | 8e74f41d | PARTIAL | rc11 yes, integ28 yes | none | Formula bar missing on Data step fixed; second reported gap not reproduced |
| 85 | 3518174583371983 | RTLCHARTS | scratch/w85-rtlcharts | 3d84ed4f (05:07Z) | 3d84ed4f | DONE | rc11 yes, integ28 yes | none | REQ-806 treemap/sankey mirror and block logical sides; ECharts has no RTL layout |
| 86 | 3518174583371986 | PDF600 | scratch/w86-pdf600 | 912d4151 (05:14Z) | 912d4151 | DONE | rc11 yes, integ28 yes | none | REQ-806 600-use-case PDF 27 s to 17.5 s, identical output |
| 87 | 3518174583371992 | CIPY | none pushed (no scratch/w87-*) | none | none | NO REPORT | NO | Local commit 390e44722 (REQ-593d policied-table message, v172 gate) never pushed; uncommitted regenerated notebooks; bisect results lost | Died mid CI-fix of python agent tests; was bisecting v120_prompt_calibration failure to commit range c0520bfd2..66df94dca (go/inspire rename); tail ends with 403 |
| 88 | 3518174583371993 | CIBACKEND | scratch/w88-ci | b4da34c9 (05:28Z) | b4da34c97 | DONE | rc11 yes, integ28 yes | none | REQ-594j valueTotalsOverlap and c23SecWire fixed; REQ-628b contradictions (implementRoutes:72, req529:52, releasedTexts:46) left |
| 89 | 3518174583371994 | CIFE | scratch/w89b-ci (earlier scratch/w89-ci) | 35f7cc43 (05:33Z) | 35f7cc436 | DONE | integ28 yes; rc11 NO | none | Rebased on 0f8e61c3b; 3 of 4 CI fixes; c26 (l), c25 (a)(f) and L7 still fail on base |
| 90 | 3518174583371995 | CIUIA | none pushed (no scratch/w90-*) | none | none | NO REPORT | NO | Local commit 4c1087739 (REQ-594m no nested button in run card; c29 tests 21/7 to 28/0) never pushed; /tmp/notes.txt triage of failing UI tests lost | Died triaging UI CI failures: REQ-628/630/648/658/821b contradictions, fx114 stale test; tail ends with 403 |
| 91 | 3518174583371996 | CIUIB | none pushed (no scratch/w91-*) | none | none | NO REPORT | NO | none known | Died while cloning the repo at start; no work done |
| 92 | 3518174583372063 | CLASSIFYREAD | scratch/w92-classifyread | 3dc5684d (05:38Z) | 3dc5684dc | DONE | integ28 yes; rc11 NO | none | Per-person 5-min read cache for classify reads (scopeClassify.js); 4980 tables: 1 table read |

## Branches not in int/rc11
- In integ28 only (rc11 head predates them): w83b-words, w89b-ci, w92-classifyread. (integ28 is not an ancestor of rc11.)
- In neither: w69-ledger, w70-ledger, w73-ledger (audit .md files only; audit/W69_rows.md, W70_rows.md, W73_rows.md absent from both).
- Never pushed: w87 (CIPY), w90 (CIUIA), w91 (CIUIB).

## Instructions from Amr in these sessions
No user messages from Amr appeared in any worker tail. The only user-role messages seen were from coordinator 46 (e.g. the w53 review) and background-monitor task notifications. Amr's decisions appear only as secondhand references: w79's old test is titled "(Amr: one at a time)" and its brief told it to say "up to 2 runs"; w73 mentions "the One-by-One mode Amr reported as broken (REQ-766)". Nothing verbatim from Amr.
