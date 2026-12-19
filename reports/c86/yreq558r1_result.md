# yreq558r1 result (continues yreq558) (REQ-558)

Continues q558f1r3 (origin/scratch/c98_q558f1r3). Step 1: origin/dev already satisfies the row (ledger text is stale). Fix on dev: 7c4689556 (agent), 2695d8fec + d7021d59a (routes), fail-first tests a4d6ec313, 28f594652, acc091bfb. Sites: backend/implementRoutes.js:2848, :3074, :3482; frontend/src/lib/valueBulk.js. Closing grep (q558f1r3): no refusal site remains. No product code change on this branch.
Earlier proof: q558f1r3 installer run 88627097478446 SUCCESS, journey 12/12 PASS (run 554080208512592), discovery run 791002312013068 SUCCESS (my-uae) on fixture wgen2_scratch.c98_q558f1_fx.franchises (no date column).
New on this branch: app/scripts/live_walk/walk558.mjs (read-only Kinds/Value-wizard walk; fails on the "no date column" refusal, an error alert, or a Retry button). Lines added: 0 src, 0 tests, 39 walk script.
Live walk: App inspire-c98-q558f1 (my-uae), session 1797664537751932707, run 179079248766973, results /Workspace/Users/amr.ali@databricks.com/walks/yreq558_20261219T073235Z.
Assets to delete (D-33) after the walk: App inspire-c98-q558f1, schema _inspire in inspire_walk_uae2, schema wgen2_scratch.c98_q558f1_fx, workspace folder c98q558f1, walk results folders (yreq558_*, q558f1r2_*).

REQ-558 FIXED origin/dev 3814bbfd0 (tests 25/25 per q558f1r3; live walk pending)
Run 179079248766973 root cause: walker false positive, not product. Screenshots show Kinds page with the notice "This table has no date column, so go/inspire assumed its records cover one year. Treat the value as an estimate." (the intended fix); walk558.mjs REFUSAL regex matched "no date column" in it. 0 console errors, 0 4xx/5xx in results.json. Fixed: isRefusal ignores the "assumed" notice; test app/scripts/live_walk/test/walk558.test.mjs (fails before: no export; 2/2 after). Lines: 0 src, +12 tests, ~+3 walk script. Resubmitting the walk (same App, my-uae).
