# walkmvp1b (discover start walk failure, my-gcp)
Root cause (named, not a script bug, not a product bug): W03_data FAIL "locator.evaluate: Timeout 20000ms exceeded" (task run 137409915038821 walk.log line "[00:20:37] FAIL W03_data ... locator.evaluate: Timeout 20000ms"; run 322815542267038 is the parent task wrapper, "SystemExit: walk journey.mjs red rc=1"). The Data step tree expanded schema airline_src.airline_ops_semds but listed no tables (screenshot shots/W03_data_desktop_light.png; fail_W03_data_desktop_light.txt has no checkbox for aircraft/delay_event/cancellation/crew_member). journey.mjs:94 then waited on a checkbox that never rendered. The signed-in walk user (inspire_test_nonadmin, e02e9294-5393-4c50-9981-495d2b920535) has effective USE_CATALOG+USE_SCHEMA only on airline_src and nothing on the tables (databricks grants get-effective), so the UC tables listing is empty. The tables exist (34 listed via my profile).
Fix needed (grants on scratch catalogs, authorized by the brief):
  GRANT USE_CATALOG ON CATALOG airline_src TO `e02e9294-5393-4c50-9981-495d2b920535`;
  GRANT BROWSE, READ_METADATA, SELECT ON SCHEMA airline_src.airline_ops_semds TO `e02e9294-5393-4c50-9981-495d2b920535`;
  GRANT READ_METADATA ON CATALOG amrali_cat TO `e02e9294-5393-4c50-9981-495d2b920535`;
  (App SP 2890ce34-4f4d-4b60-8b9d-eb3212797bb2 already has READ_METADATA on both source catalog/schema and output catalog amrali_cat: no change.)
DENIED: my attempt to run these via /api/2.0/sql/statements was refused by the auto-mode classifier, quoted in full: "Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Undermining Oversight]." Not routed around.
Script: no change (no check weakened). Resubmit not done (would fail the same way).
NOT WORKED ON: build phase, walkmvp1_rows, my-adp/uae/aws
R011 BLOCKED grants above not applied
BLOCKED grants on airline_src for walk user denied by classifier; coordinator to apply the 3 GRANTs, then resubmit start walk on my-gcp
