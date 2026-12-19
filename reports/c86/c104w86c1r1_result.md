# c104w86c1r1 result (REQ-071, REQ-080, REQ-133)

Continuation of c104w86c1 (rows copied from its result; none walked live yet).

REQ-071 BLOCKED not walked live. On dev: 202b7719d (leak step scans commit messages only after dev). Check just made: the last 3 completed dev CI runs (50438524472, 50435725573, 50431864926) show "leak scan against origin/main" = failure; the failure reason was not read yet (log fetch timed out). The ledger proof (leak job green on a dev push) is therefore NOT met.
REQ-080 BLOCKED not walked live. On dev: capped counts in app/agent/agent/app_shell/server/shell_sql.py, pinned by c47pin_req080_test.py. Missing: 10M-row fixture (plan: schema c98_c104w86c1_src in amr_ali_cat, range-generated table) and the live build walk.
REQ-133 BLOCKED not walked live. On dev: fit_text_limits at app/agent/agent/app_shell/server/shell_sql.py:757. The trigger is a model-generated question over 240 characters, which the UI cannot force; needs a check against the installed bundle.

Progress (profile my-aws, catalog amr_ali_cat): installer run 570212470428132 SUCCESS; scratch App inspire-c98-c104w86c1 RUNNING (https://inspire-c98-c104w86c1-7474654331476930.aws.databricksapps.com), build v1.6.2-rc.9 dry-run from 68645c4ff. Setup-skipped walk submitted: run 654372614204034 on my-aws, results in /Workspace/Users/amr.ali@databricks.com/c98c104w86c1/c104w86c1r1_20261219T064535Z.
Created for D-33 cleanup (not yet cleaned): App inspire-c98-c104w86c1, workspace folders c98c104w86c1 (incl. walk results), installer-created schema in amr_ali_cat, ~/rcset_c104w86c1.json.
Not worked yet: fixture, REQ-071 leak-failure cause, REQ-080/133 walks, cleanup.
WAITING 654372614204034 my-aws read walk results (prove envSkipsSetupWizard true), read the leak-step log of run 50438524472, build the 10M fixture, walk REQ-080/133 at 1440x900 and 1280x800, D-33 cleanup
