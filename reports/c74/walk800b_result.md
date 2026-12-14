# walk800b result (REQ-800 review rows, REQ-102, C74-VALUE-ANSWERS-403, REQ-608 R03)
Branch scratch/c74_walk800b from origin/dev head 5f380d04efe34d87276383366021ffeeb771ad99 (contains 5f380d04e and 7cbad5fdb).
Build: release v1.6.2-rc.8 built from that head (assets via the Databricks pypi proxy and the workspace assets_cache). App zip 9383031 bytes, assets tar 358174720 bytes.
Install: NEW scratch App inspire-w800-c74 on my-aws, https://inspire-w800-c74-7474654331476930.aws.databricksapps.com, state RUNNING. Installer serverless job run 45814761586801 (task run 538432848799350) SUCCESS, via workspace installer in folder inspire_w800_c74. The 358 MB tar exceeded the 50 MB import limit: staged via a UC volume, copied by serverless run (copy task SUCCESS).
Cancelled by me: an early installer run 634158805107380 (submitted before the tar was in place).
Walk runs (my-aws, serverless, walk SP, tables = 8 in one small scratch schema):
- start phase (wizard to Discover launch, 1440x900): run 1078595906235107, results folder /Workspace/Users/amr.ali@databricks.com/walks/w800b_start_20261214T152225Z (started 15:22Z, not read by me)
- probe (setup wizard skipped via /api/defaults, served asset hash): run 1023107667866025, results folder .../walks/w800b_probe_20261214T152257Z/probe.json (not read by me)
Rows:
setup-wizard-skipped BLOCKED not verified by me, read probe.json of run 1023107667866025
served-asset-hash BLOCKED same probe.json (build hash expected from frontend/dist: index-B5ESOW2j.js or index-BhVJTlsA.js, not confirmed)
Discover launch WAITING run 1078595906235107 (not confirmed finished)
R01_list, R02_detail, R03_value, W09 value/answers, REQ-102 no-data state BLOCKED not run: needs the session id from the start run, then a review-phase walk (journey.mjs --phase review --session ID) at 1440x900 and a separate job at 1280x800
REQ-608 R03 BLOCKED not run: needs the review session to see whether an unvalued row exists; if none, record BLOCKED 'no unvalued row'
Harness (not in dev; rebuilt from git 304ab4a4d app/scripts/live_walk plus reports/c73/walkT3_journey.mjs as journey.mjs, plus my probe800.mjs) lives in ~/c74w800b/scripts on the Arclet (not persisted).
Not worked on: any fix (no 403 seen yet), my-uae, vibe, uninstall, Docs.
WAITING 1078595906235107
