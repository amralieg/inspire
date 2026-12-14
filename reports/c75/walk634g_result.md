# walk634g (REQ-634, builder for Coordinator 78)
- Root cause of build walk run 652371240674666 (my-gcp, both task runs 933739626905932 and 256528094225789): NOT a script defect and NOT a product defect. The Build MVP wizard (step 4) kept "All Good, Build it Now" disabled, saying "go/inspire cannot manage Serverless Starter Warehouse ... App cannot be built: Needs access go/inspire does not have on the SQL warehouse" (results step3.txt). The installed App's service principal had no CAN_MANAGE on warehouse 2023d0a3a188bd24 on my-gcp. The walk waited 180 s, then the click timed out (rc=1). The wizard blocked correctly.
- Fix (workspace grant, my-gcp only): CAN_MANAGE for the App service principal on the warehouse; verified in get-permissions.
- Script hardening (walkgen_build.mjs): when the final button is still disabled it dumps a "blocked" step and throws "BUILD BUTTON DISABLED: <blocker lines>" instead of a bare click timeout. Syntax checked (node --check); not yet exercised live.
- Resubmitted the build walk: run 888106907567242 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/walks/w634g_build_20261214T233707Z (build takes about 30 min).

R01 BLOCKED generated App 1440x900: build run 888106907567242 not finished
R02 BLOCKED generated App 1280x800: same
R03 BLOCKED dashboard 1440x900: same
R04 BLOCKED dashboard 1280x800: same
R05 BLOCKED alert exists and is scheduled: same
Not worked on: R01-R05 walks, product code. Residual risk: a later wizard check may still block (e.g. other grants); step dumps in the results folder show it.

WAITING 888106907567242 next: read the results folder for the generated App, dashboard and alert ids, then walk634_gen.mjs --dash ID --alert ID --warehouse 2023d0a3a188bd24 rows R01-R05 via submit_walk.py on my-gcp
