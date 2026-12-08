# WS-CUJ-C MVP registry (owned by WS-CUJ-C 49.5; owners report to 3155784539721229, WS-CUJ-C writes the lines)

Amr approved (D-AMR-06, ~11:50Z): WS-CUJ-C sessions build and uninstall their OWN c47c_ test MVPs on inspire-rc2g-uae; no failure email; notify_audit after each; never touch another session's MVP (inspire-c47-bakery-commerce is CUJ-B GAPS', read-only).
Discover session for all: c47c_run1 = 1796675406462621738 (tables inspire_kinds_rc7.c47_walk.sales_*). Base: integ32 7958f3bf.

Line format read by run_all.py: `MVP-BUILT: c47c_<name> session=<id> app=<app name> url=<App URL> owner=<topic> usecase=<id> state=<state>`

| # | Use case | App name | Owner (builds, may vibe/uninstall) | Readers | Build walk run | State |
|---|---|---|---|---|---|---|
| 1 | AI006UC002 Flag Duplicate Sales Entries | inspire-c47c-run1-commerc-b6ea | genapp 3155784539721531 | all (read-only reference) | walk 56802346715095 (c47c_genapp_mvp1b; first try 411289519211367 failed at step 14, script fix); build job run 614455032855875 | BUILT: job TERMINATED SUCCESS (card "Warnings, 52m 26s, 7 warnings"), App RUNNING/ACTIVE https://inspire-c47c-run1-commerc-b6ea-3642885996758754.14.azure.databricksapps.com |
| 2 | AI006UC004 Flag Unusual Sales Transactions | inspire-c47c-run1-commerc-3bad | vibe 3155784539721536 | genapp C23 (read-only) | walk 90105059939295 (SUCCESS, 11/11 PASS, no walklib crash); build job 380712054765451 (email {}) | BUILT: card v1 "Warnings, 52m39s, 7 warnings" (data-quality note), App RUNNING https://inspire-c47c-run1-commerc-3bad-3642885996758754.14.azure.databricksapps.com |
| 3 | AI006UC006 Coach Underperforming Franchises | inspire-c47c-run1-commerce | buildlife 3155784539721527 | none | walk 422997476670166; build job 1026572497902825 run 734904520722218 | BUILT: card "v1, MVP READY WITH WARNINGS", $8.6K provisional, score 6.4; job run TERMINATED SUCCESS; App RUNNING/ACTIVE (verified by WS-CUJ-C) https://inspire-c47c-run1-commerce-3642885996758754.14.azure.databricksapps.com |

| 4 | AI006UC007 Recall Lapsed Customers | joins inspire-c47c-run1-commerce (shared with #3; Delta storage, #3's warehouse) | buildlife 3155784539721527 | none | walk 903924131812548; build job run 609284039887403 | BUILT: build job run 609284039887403 TERMINATED SUCCESS (verified by WS-CUJ-C); shares App inspire-c47c-run1-commerce with #3 |

App names come from the product (inspire-<business>-<domain>[-suffix]); the wizard has no App-name field, so the c47c-* names asked of the walks were not applied. Mapping by App description (databricks apps list, 13:3xZ): each MVP has its OWN App; all are created by the App SP 2b2934d4. Uninstalling one does not affect the others.
O-02 (buildlife): the build moves the result table from the own-place schema (_inspire_c47c_run1_<uc>) to inspire_kinds_rc7._inspire.<uc>_s<session>_out; uninstall leave-nothing checks must cover both.

MVP-BUILT: c47c_mvp3 session=1796675406462621738 app=inspire-c47c-run1-commerce url=https://inspire-c47c-run1-commerce-3642885996758754.14.azure.databricksapps.com owner=buildlife usecase=AI006UC006 state=BUILT
MVP-BUILT: c47c_mvp1 session=1796675406462621738 app=inspire-c47c-run1-commerc-b6ea url=https://inspire-c47c-run1-commerc-b6ea-3642885996758754.14.azure.databricksapps.com owner=genapp usecase=AI006UC002 state=BUILT

Generated data jobs (created by the App SP, daily 06:00 schedule, created UNPAUSED, paused by notify_audit --fix ~16:10Z; email_notifications {} on all): #1 383131748113092 (d5f21b83), #2 178885918265866 (b51bb290), #3 410358632329059 (f31b43bc). D-CUJC-07: a daily refresh schedule on a generated data job is product design (REQ-800), not a rule-7 defect.
MVP-BUILT: c47c_mvp2 session=1796675406462621738 app=inspire-c47c-run1-commerc-3bad url=https://inspire-c47c-run1-commerc-3bad-3642885996758754.14.azure.databricksapps.com owner=vibe usecase=AI006UC004 state=BUILT
Note #4: Build custom defaults a sibling to JOIN the existing domain App; #3 and #4 share inspire-c47c-run1-commerce. C17 (uninstall #3) must show the shared-App warning (REQ-339) and keep #4 working; C18 bulk-undeploys #3 + #4 (one App). Decision D-CUJC-08: no extra separate-App build.
MVP-BUILT: c47c_mvp4 session=1796675406462621738 app=inspire-c47c-run1-commerce url=https://inspire-c47c-run1-commerce-3642885996758754.14.azure.databricksapps.com owner=buildlife usecase=AI006UC007 state=BUILT
