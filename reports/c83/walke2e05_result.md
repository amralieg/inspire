# walke2e05: continuation of walke2e04 (my-gcp, shared App inspire-c80-walk634n, dev a35464e58 + a4de4386f)
Root cause of runs 197456463207176 / 1041127514544899 (FAILED attempt 0, retry attempts cancelled): walk-script bug + environment. Old journey.mjs ran with --wait against a session already done (12:07); the browser sat on the App login page ("job=?" for 90 min, token expired) and M02 failed; no product fault. Fix: journey.mjs reruns without --wait (REQ-E2E-01); a4de4386f (M02 accepts "Finished") cherry-picked as 23b1c4311 because it was not on dev.
E2E-01 R01_list desktop 1440x900 PASS run 669288159528278, 0 console errors, 0 4xx/5xx, shot shots/R01_list_desktop_light.png in results folder e2e05_review_desktop_20261215T145337Z
E2E-01 R02_detail desktop 1440x900 PASS run 669288159528278, same folder
E2E-01 R03_value desktop 1440x900 PASS run 669288159528278, same folder
E2E-01 R01_list laptop 1280x800 PASS run 741724069181428, 0 console errors, 0 4xx/5xx, folder e2e05_review_laptop_20261215T145354Z
E2E-01 R02_detail laptop 1280x800 PASS run 741724069181428
E2E-01 R03_value laptop 1280x800 PASS run 741724069181428
E2E-01 D01..D0504 docs desktop 1440x900 (25 rows: D01, D02 wizard+make, D03 wizard+make, D04 list+dl01-15, D0501-04) PASS run 142689208158407 (docs_desktop folder e2e04_docs_desktop_20261215T122021Z), 0 console errors, 0 4xx/5xx
E2E-01 M01_docs, M0201-04 docs read-only laptop and phone x light and dark (20 rows) PASS in the same run 142689208158407
NOT DONE: MVP walk (not named in this task's rows); Product issues: none found.
Created assets: none (no App, job, Genie space, dashboard or alert created; walk jobs are one-time submits; results folders under /Workspace/Users/.../walks/ left as evidence).
Extra docs-laptop run 706227335050507 cancelled (redundant: run 142689208158407 already covers laptop/phone read-only screens).
DONE 7fb7997bc
