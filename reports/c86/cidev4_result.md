cidev4 submitted on dev 09b02936278bb93f48dc5d9b49077e6a5b717113 (all suites incl. installer; 105 shards each, max-parallel 24)
my-aws run 13759723511523 RUNNING, results /Workspace/Users/amr.ali@databricks.com/inspire_ci/cidev4/results/09b0293627_20261217T012523Z
my-gcp run 383704862900080 RUNNING, results /Workspace/Users/amr.ali@databricks.com/inspire_ci/cidev4/results/09b0293627_20261217T012527Z
Helpers: submit_ci.py and ci_reds.py from origin/fix/c93_ciflake1 (app/scripts/ci/, not on dev); ci_task.py and ci_task.sh from commit a2ba2a79f (coord47/ci/).
Baseline: cidev3 (dev 662f97788) runs my-aws 337961500443896 and my-gcp 27302723372684 were still WAITING at its last commit, so no cidev3 results file exists.
Next: when both end, run `python3 -I ci_reds.py my-aws:13759723511523 my-gcp:383704862900080`, compare with cidev3 runs, classify reds new (fixcleanup1, fix585r9e, fixreview500 since 662f97788) vs pre-existing.
my-gcp 383704862900080 ended INTERNAL_ERROR / FAILED (RUN_EXECUTION_ERROR, CLIENT_ERROR): 'Task frontslow_1of1 failed with message: Workload failed, see run output for details.' Run lasted 5732 s; task list shows 164 task attempts: 65 SUCCESS, 99 FAILED (e.g. frontend_13of64, frontend_3of64), the rest not run. Per-test reds not yet read.
my-aws 13759723511523 still RUNNING at last check: 40 SUCCESS, 134 FAILED, 4 BLOCKED, 1 RUNNING task attempts.
WAITING 13759723511523 my-aws: when it ends run ci_reds.py on aws and gcp, compare with cidev3 runs, classify reds
