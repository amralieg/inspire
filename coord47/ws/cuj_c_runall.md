# WS-CUJ-C run_all results (baseline + integ31 re-walk, 2026-12-08)

Command to re-walk all 24: `cd coord47/walk/cuj_c && python3.12 run_all.py --mvp-session <session with built MVPs> [--mvp 'c47c_a|c47c_b'] [--gen-apps app1,app2]` (own MVPs are also read from MVP-BUILT lines of cuj_c_setup.md / cuj_c_setup31.md). Defaults: cap 3 active c47c runs, 120 s stagger. Hook: `--sql-check label=SQL` (repeatable) is passed to every script as `--sql-check` (REQ-461); generated-App CUJs record `databricks apps get` status before the walk.

Baseline on integ28 (first walks, run 08:35Z): C01 buildtab PASS 6 cells, C19 PASS, C02 harness faults (Permission Required modal), C20 AMBER (runs 862108371143730, 615819741844031, 158095805177302). Rows below are the final integ31 walks.

| CUJ | RAG | Job run | Results folder | App version | Detail |
|---|---|---|---|---|---|
| C47-CUJ-C01 | FAIL (C01_pick 403 app-reads x4 cells; C01_buildtab/built_states NOT-RUN no MVP state) | 838139483017109 | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c01_20261208T112522Z | v1.6.2-rc.7 (served by integ31 per coordinator; label unchanged) | see walk.log/results.json |
| C47-CUJ-C02 | PASS (48 rows, failure email cleared and empty, Build never pressed; F02 refusal gone, step 4 offers 'All Good, Build it Now') | 618530883349730 | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c02_20261208T111516Z | v1.6.2-rc.7 | see walk.log/results.json |
| C47-CUJ-C19 | PASS (18 rows) | 838139483017109 | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c01_20261208T112522Z | v1.6.2-rc.7 | see walk.log/results.json |
| C47-CUJ-C20 | FAIL (C20_03 desktop/light harness timeout 5 s; all other cells AMBER: no listings, F04/F05 expected) | 925178260308721 | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c20_20261208T095430Z | v1.6.2-rc.7 | see walk.log/results.json |
| C47-CUJ-C03 | NO-SCRIPT | - | - | - | not walked |
| C47-CUJ-C04 | NO-SCRIPT | - | - | - | not walked |
| C47-CUJ-C05 | NO-SCRIPT | - | - | - | not walked |
| C47-CUJ-C06 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C07 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C08 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C09 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C10 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C11 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C12 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C13 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C14 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C15 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C16 | NO-SCRIPT | - | - | - | not walked |
| C47-CUJ-C17 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C18 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C21 | NO-SCRIPT | - | - | - | not walked |
| C47-CUJ-C22 | NO-SCRIPT | - | - | - | not walked |
| C47-CUJ-C23 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
| C47-CUJ-C24 | BLOCKED-F02 (no own/any built MVP session for the CUJ; F02 itself no longer refuses on integ31) | - | - | - | not walked |
