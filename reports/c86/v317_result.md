# v317 result (REQ-317)

Branch scratch/c98_v317 from origin/dev 56d14ea0e. Nothing changed in code: lines added/removed src 0/0, tests 0/0.

Finding 1: REQ-317 is a test-only Python-suite row (ledger row 557), already satisfied on dev by d69eee3a9 (g317 result, PASS). It has no UI surface. The gap the brief names (Copy button clipboard text, scrollable statement box) is recorded under REQ-300 (g300 result, "Not proven live"); walk300_408.mjs on dev covers both (REQ-300 verdict checks onlyGrants, noProse, copyLineCount, box overflowY).
Build: dry-run release v1.6.2-rc.9 of 56d14ea0e assembled (leak scan 0 hits, nothing published); assets built through the pypi proxy.
Install: my-gcp installer run 877379472900082 FAILED at step create_app: "Failed to create app inspire-c98-v317. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (it had 98 when I started, 100 when the install reached the create step; other sessions took the slots).
Fallback my-aws: `databricks apps create inspire-c98-v317 --profile my-aws` -> "Failed to create app inspire-c98-v317. Workspace 7474654331476930 has reached the maximum limit of 100 apps." my-uae and my-adp are barred by the brief.
No App means no walk, no screenshots, no hash check. The walk was not run, so there is no verdict on the Copy/box gap.
Cleanup (D-33): fixture schema c98_wk8_inst.c98_v317_fx dropped on my-gcp (verified by SHOW SCHEMAS: none); workspace folder /Users/amr.ali@databricks.com/c98v317 deleted (get-status: does not exist). No App, job, alert, dashboard or Genie space was created. Local release kept in ~/c98w/v317/work (v1.6.2-rc.9-dry release files) for a re-install.
Skipped (destructive, not mine): deleting other sessions' Apps to free a slot. amr-asks.sh beside this file lists the 5 STOPPED Apps on my-gcp (not inspire-c98 ones) and the delete command.
Not worked: the live walk of the Copy button and statement box (REQ-300 gap).
REQ-317 PASS (test-only row, g317 evidence d69eee3a9; no UI surface); Copy/box gap BLOCKED: both allowed profiles at the 100-App limit
BLOCKED my-gcp and my-aws both at the 100-App limit, App inspire-c98-v317 cannot be created; free one slot (delete a stopped App) then resume: drive_install.py with ~/rcset_v317.json
