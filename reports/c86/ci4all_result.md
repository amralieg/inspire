# ci4all result (REQ-1456, D-G11-10)

Script: app/scripts/serverless_ci.py (+ serverless_ci_runner.py), test app/agent/tests/test_serverless_ci.py (13 passed locally, includes must-fail: no SHA, cluster spec). Branch scratch/c98_ci4all, script commit 4cdb225.
Tested SHA (origin/dev): 84967f117b9b11ae008e340840cfc0bfd46c4f90. Snapshot = one git-archive tgz per SHA under /Workspace/Users/<me>/inspire_ci/snap/<sha>/ (30 MB, uploaded once per profile). No token in any job or parameter.
Active check (`jobs list-runs --active-only`, 400 s after launch): my-uae 4, my-aws 4, my-gcp 4, my-adp 4.
Not verified: whether node exists on serverless. The runner checks at run time and, for backend/shell/frontend, prints "node not available on serverless" and runs the py shard instead; this launch used py shards only, so node is untested. The pass/fail of the 16 runs is unknown; the coordinator reads it.
D-33: no App, job, alert, dashboard or Genie space created. Left in the workspaces: folder inspire_ci/ (snapshot and runner, needed by the runs) and inspire_ci/snap_probe on my-gcp (30 MB probe file, mine, not removed).

ci4all-uae-py-1of4 LAUNCHED my-uae run 909625171097109
ci4all-uae-py-2of4 LAUNCHED my-uae run 541602898742961
ci4all-uae-py-3of4 LAUNCHED my-uae run 18229021514849
ci4all-uae-py-4of4 LAUNCHED my-uae run 1013728378217042
ci4all-aws-py-1of4 LAUNCHED my-aws run 1075547747105462
ci4all-aws-py-2of4 LAUNCHED my-aws run 820558743758333
ci4all-aws-py-3of4 LAUNCHED my-aws run 462477369329595
ci4all-aws-py-4of4 LAUNCHED my-aws run 981292162636654
ci4all-gcp-py-1of4 LAUNCHED my-gcp run 191692099565546
ci4all-gcp-py-2of4 LAUNCHED my-gcp run 556715826115848
ci4all-gcp-py-3of4 LAUNCHED my-gcp run 149591585997490
ci4all-gcp-py-4of4 LAUNCHED my-gcp run 298613022394150
ci4all-adp-py-1of4 LAUNCHED my-adp run 586461480275792
ci4all-adp-py-2of4 LAUNCHED my-adp run 110017903193022
ci4all-adp-py-3of4 LAUNCHED my-adp run 579325363230301
ci4all-adp-py-4of4 LAUNCHED my-adp run 270739089533484
WAITING 909625171097109 541602898742961 18229021514849 1013728378217042 1075547747105462 820558743758333 462477369329595 981292162636654 191692099565546 556715826115848 149591585997490 298613022394150 586461480275792 110017903193022 579325363230301 270739089533484 read results (run ids per profile above)
