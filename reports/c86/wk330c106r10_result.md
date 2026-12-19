# wk330c106r10 (continues wk330c106r7; REQ-330 live walk) result

Dev tip walked: 18c9caed5. Branch scratch/c98_wk330c106 from origin/dev.

Earlier attempts (origin/scratch/c98_q330, q330n, q330g7, q330g7r1): all NOT-WALKABLE on a bare installer App. The check needs a delivered MVP App with a built Genie space and Genie rows (discovery + MVP build), so this walk builds one. Unit proof f12_genie_answer_test.py = 16 passed on q330n.

Setup state (work folder ~/c98w/wk330c106, Arclet inspire-w14; paths are not in git):
- Settings ~/rcset_wk330c106.json (profile my-aws, warehouse 7c313dcbcd3119c1, schema amr_ali_cat.c98_wk330c106_inst, scratch App inspire-c98-wk330c106, workspace folder c98wk330c106). SDK venv it/venv.
- Dry-run release v1.6.2-rc.8 built from dev 18c9caed5 (it/work/v1.6.2-rc.8-dry; assets extracted to it/assets for rc_release --assets).
- Installer job submitted on my-aws: run 85349484241184 (05:13Z).

Next steps for the continuing session:
1. Read run 85349484241184 (databricks runs get --run-id 85349484241184 --profile my-aws); if SUCCESS: databricks apps get inspire-c98-wk330c106 --profile my-aws must show RUNNING; prove setup wizard skipped (defaults endpoint) and served asset hash = build.
2. Launch discovery + one MVP build on a fixture (walk script lifecycle.mjs or journey.mjs; fixture with a payment-method orders table, 3000 rows, as mvpapp_reqs.mjs expects), then run mvpapp_reqs.mjs --rows 330 --vp desktop and laptop against the delivered MVP App via submit_walk.py (my-aws, --base /Workspace/Users/amr.ali@databricks.com/walks, '--' before the walk's own args). Compare the answer's order count with SQL.
3. D-33 cleanup: App inspire-c98-wk330c106, any MVP App/jobs/dashboard/Genie space, schema amr_ali_cat.c98_wk330c106_inst.

REQ-330 WAITING (no PASS/FAIL yet; install not yet read)

Continuation wk330c106r2: installer run 85349484241184 TERMINATED SUCCESS (my-aws, v1.6.2-rc.8 dry-run from dev 18c9caed5). App inspire-c98-wk330c106 RUNNING at https://inspire-c98-wk330c106-7474654331476930.aws.databricksapps.com. Prior work folder was on another Arclet and is gone; rebuilding fixture next.
Fixture (my-aws): amr_ali_cat_02.c98_wk330c106_data.orders (3000 rows; card/cash/online 1000 each) and customers (400). Grants done: walk SP read + CREATE SCHEMA on amr_ali_cat_02 and amr_ali_cat; App SP read on amr_ali_cat_02, create/modify on both. Discovery start walk (journey.mjs --phase start) submitted: run 1086752233338443, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r1_20261219T053023Z.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, any MVP App/jobs/Genie space, workspace folders walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL (needs discovery, MVP build, then mvpapp_reqs.mjs --rows 330 at desktop and laptop; compare order count with SQL = 3000).

Continuation wk330c106r2: run 1086752233338443 (my-aws) FAILED: journey.mjs W04/W06/W07/W08 got 409 POST /api/run/check, W09_launch click timeout. Root cause (walk results.json badBodies): the App service principal held MODIFY, CREATE TABLE and CREATE SCHEMA on the source catalog amr_ali_cat_02 (granted by r1 setup); the product refuses a run when the App can write to source data ("go/inspire only reads customer data"), correct behaviour, not a product bug. Fix: REVOKE MODIFY, CREATE TABLE, CREATE SCHEMA ON CATALOG amr_ali_cat_02 FROM the App SP; SELECT/USE/READ METADATA kept (SHOW GRANTS confirmed). The App writes only to the install catalog amr_ali_cat.
Resubmitted the same discovery start walk (journey.mjs --phase start) on my-aws: run 313946166776811, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r2_20261219T054037Z.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, any MVP App/jobs/Genie space, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r3: run 313946166776811 (my-aws) FAILED at W03 only: it was submitted without --tables ("needs at least 2 tables ... got 0"). J01, J02, W01, W02 PASS: the 409 grant fix from r2 held (no 409 at the check step yet; W04 onward was BLOCKED by W03). Infrastructure fine, walker args error, not a product bug.
Resubmitted journey.mjs --phase start with --tables amr_ali_cat_02.c98_wk330c106_data.orders,amr_ali_cat_02.c98_wk330c106_data.customers on my-aws: run 154527397698494, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r3_20261219T055035Z.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, any MVP App/jobs/Genie space, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r4: run 154527397698494 (my-aws) SUCCESS: J01, J02, W01-W09, M01 PASS, no 409 (grants held). JOURNEY_SESSION=1797659637118944260; discovery job run 631950403705225 TERMINATED SUCCESS (my-aws).
Submitted mvp.mjs --session 1797659637118944260 --vp desktop --wait-min 4 on my-aws: run 907057025762986, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r4_20261219T061031Z.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, the MVP App/jobs/Genie space from the build, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r5: run 907057025762986 (my-aws, mvp.mjs) SUCCESS as a job but rows B03-B06 FAIL: B03_start timed out (20 s click on "All Good, Build it Now": the button was still disabled on the last wizard step, trace showed "Checking access"), so no MVP build was ever started; B04 ended "Build MVP", B05/B06 followed. B01, B02 PASS. The first use case is "Segment Customers by Value" (customers, 400 rows).
Walker fix (mvp.mjs, no product code): B03 now waits up to 150 s for the final button to enable and records meta.finalState (button count, disabled, last 700 chars of the dialog) and meta.allUcs. Resubmitted mvp.mjs --session 1797659637118944260 --vp desktop --wait-min 4 on my-aws: run 545293177452127, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r5_20261219T062330Z.
If finalState shows the App cannot read its sources, grant the App SP the missing privilege and resubmit; if the UC reads only customers, rerun with --uc <a use case that reads orders> because REQ-330 asks for orders by payment method.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, the MVP App/jobs/Genie space from the build, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r6: walk run 545293177452127 (my-aws, mvp.mjs) SUCCESS as a job. B01, B02, B03 PASS (the final wizard button enabled after the access check; the build started). B04 FAIL "MVP cell ended as Building..." after 278 s, so B05/B06 FAIL (no Open MVP page yet). Not a product failure yet: the MVP build job run 538675474825756 ("go/inspire - MVP - AI064UC001 Segment Customers by Value - v1", my-aws, started 06:25Z) is still RUNNING at 06:34Z (inspire_notebook task). The only use case offered is "Segment Customers by Value", which reads customers (400 rows); REQ-330 asks for orders by payment method, so after the build check whether the MVP's Genie space covers orders; if not, a use case over orders is needed (no other UC is offered by this discovery).
Next: when run 538675474825756 ends, re-read the row with mvp.mjs --session 1797659637118944260 --vp desktop --no-start (submit_walk.py, my-aws, --base /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2, -- before walk args), take the MVP App URL, run mvpapp_reqs.mjs --rows 330 --vp desktop then laptop with WALK_APP = that URL, compare the order count with SQL = 3000, then D-33 cleanup.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, the MVP App/jobs/Genie space from the build, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r7: MVP build run 538675474825756 (my-aws) ended INTERNAL_ERROR:FAILED after about 2.4 h: task inspire_notebook, "RuntimeError: The use case MVP failed for AI064UC001; the Build page shows each step and error." The job output carries no step detail, so the per-step error is on the Build page. Resubmitted the read-only mvp.mjs --session 1797659637118944260 --vp desktop --no-start on my-aws to read it: run 226772729324709, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r7_20261219T085346Z.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, the MVP App/jobs/Genie space from the build, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r8: run 226772729324709 (my-aws, mvp.mjs --no-start) SUCCESS as a job, but B01 FAIL ("no Build MVP button on the list"), B04 FAIL (mvp cell "?" for 25 min), B05/B06 FAIL (no Open MVP page). The Review row no longer shows a Build/Open button after the failed build 538675474825756 (task inspire_notebook, RuntimeError "use case MVP failed for AI064UC001"; the job output has no step detail), so the failing step is only on the Build page. Not yet classified infra vs product.
Added read-only walker app/scripts/live_walk/mvpread.mjs (dumps the Review page text, buttons and links, then clicks the first failed/error text). Submitted on my-aws: run 348762843058598, results /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2/wk330c106r8_20261219T092612Z.
To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, the MVP App/jobs/Genie space from the build, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106.
REQ-330 not yet PASS/FAIL.

Continuation wk330c106r9: run 348762843058598 (my-aws, mvpread.mjs) SUCCESS as a job but READ saw "App Not Available" (503 GET /): the scratch App inspire-c98-wk330c106 no longer exists (databricks apps get: "does not exist or is deleted"), so the Build page cannot be read and the MVP App never existed. Root cause of the failed MVP build 538675474825756 read from its notebook output instead (job run 143167887889184): AI064UC001's App step was set to JOIN the App inspire-live-walk-customer-2, built by another session (AI016UC001, session 1797603627105399635, creator "unknown") whose source folder /Workspace/Shared/inspire-c98-qe2e01/... had been deleted; _implement_app_host raised ImplementBlocked "the pages of the App ... could not be read" and the whole MVP failed (REQ-330 B04/B05/B06 FAIL, product defect).
Why it was offered: mergeTarget filters other installs by a UUID creator (D-C90-03), but this App's creator is "unknown", and the settings read 404 was swallowed (null), so a build-refused App stayed a merge target.
Fix (app/backend/lib/inspireImplement.js appSourceGone + mergeTarget 7th arg, app/backend/implementRoutes.js appSettingsRead): an App whose settings read answers 404 is not offered. Test: implementGreenHub.test.js "REQ-330: an App whose source folder is gone ..." (fails before: appSourceGone undefined; passes after). noCompanyNames 11/11, implementGreenHub 10/10, notebook cmp and bundle clean. implementGreenBuild.test.js has 1 failure in this clone: package 'react' not installed (environment, same before the change); node suites to be proven on GitHub CI for this branch (serverless node hold).
D-33: the scratch App is already gone. Still to delete: schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, MVP job go/inspire - MVP - AI064UC001 (job 663469603407314 schedule), Genie space and workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106, /Workspace/Shared/inspire-c98-wk330c106.
REQ-330 live PASS/FAIL: FAIL for B04-B06 (product defect above, fixed on this branch, not yet re-walked).

Continuation wk330c106r10: read run 348762843058598 outcome from r9 (already done: App gone, MVP build failed on a stale JOIN target; fix on this branch at d1334a8d4). No new run submitted: a re-walk needs a fresh install, discovery and an MVP build (the last build ran about 2.4 h), and must walk a build that contains the fix, which is not on dev yet.
D-33 cleanup done on my-aws: MVP job 663469603407314 deleted; workspace folders walks_wk330c106r2 and /Workspace/Shared/inspire-c98-wk330c106 deleted; walks_wk330c106r1, walks_wk330c106 and c98wk330c106 were already absent; schemas amr_ali_cat.c98_wk330c106_inst and amr_ali_cat_02.c98_wk330c106_data were already absent; scratch App already gone; no Genie space or MVP App named for wk330c106 found. Nothing left to delete.
REQ-330 B04 FAIL, B05 FAIL, B06 FAIL (MVP never built; product defect: a build-refused App stayed a merge target; fix d1334a8d4 with test implementGreenHub "REQ-330: an App whose source folder is gone ...", not yet re-walked). B01-B03 PASS (r6). Node suites: prove on GitHub CI for this branch.
Next for the coordinator: merge the fix to dev, then dispatch a fresh REQ-330 walk (install, discovery, MVP build with --uc on a use case that reads orders, mvpapp_reqs.mjs --rows 330 desktop and laptop).
DONE e1e2d0881
