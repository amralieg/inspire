# hz02 result (REQ-232, REQ-241, REQ-247, REQ-250, REQ-251)
Build: dry-run release v1.6.2-rc.9-dry of origin/dev 77dfb9587 (includes febd13410, REQ-1481..1485, and the REQ-1419 installer fix), 0 leak hits. Built main bundle index-DCl4bUAC.js, stylesheet index-BHxzpTyg.css.
Install: installer run 615430930032267 (my-aws) SUCCESS 18:28Z onto the existing App inspire-c98-c104w15 (no App created). databricks apps get: RUNNING, deployment 01f1fbd9ae891e1eb5b8943d32c89435 SUCCEEDED, 18:26Z.
Smoke walk run 261309967337547 (my-aws) PASS on the installed App at 1440x900 and 1280x800: 0 console errors, 0 page errors, no 4xx/5xx. The smoke walk does not print asset names, so the served hash is NOT yet compared to the built hash (a hash walk, walkSetupSkipped, run 961228307303569 my-aws, results /Workspace/Users/amr.ali@databricks.com/walks/hz02hash_20261219T183830Z).
Local test proof (python -m pytest, repo test command, 3 files per run, dev 77dfb9587): v164_settings_decisions_test + rc2_fix_genie_companions_test + rc2_fix_join_scope_test = 42 passed; rc2_fix_app_fit_companions_test + fx71_segment_companions_test + p73_placeholder_default_test = 18 passed.
REQ-232 NOT-WALKABLE Settings Save lives in a built, published per-user MVP App; no such App exists on this installed build. Evidence: v164_settings_decisions_test (REQ-232 grant test) passes on dev 77dfb9587. Not claimed PASS.
REQ-241 NOT-WALKABLE the live-vs-side version rule needs two published builds of one use case; none exist. Evidence: backend implementLiveVersion and UI liveSideVersion tests exist on dev; not run here (frontend node_modules absent, node suites are on hold until REQ-1471). Not claimed PASS.
REQ-247 NOT-WALKABLE Genie Agent join scoping shows only in a full MVP build. Evidence: rc2_fix_join_scope_test and rc2_fix_genie_companions_test pass on dev 77dfb9587. Not claimed PASS.
REQ-250 NOT-WALKABLE the N06-U01 App-fit check runs at publish of a built MVP. Evidence: rc2_fix_app_fit_companions_test and fx71_segment_companions_test pass on dev 77dfb9587. Not claimed PASS.
REQ-251 NOT-WALKABLE the widget-bound refusal shows only when a generated notebook is built. Evidence: p73_placeholder_default_test passes on dev 77dfb9587. Not claimed PASS.
Why no MVP walk: the only MVP build on this App (run 608658826252168, 89 min) failed before the fix, and the restriction on creating Apps (all workspaces 100/100) stops a build that would need a new App. I did not submit a new MVP build in this session (time budget 3600s, an MVP build took 89 min); that is a gap, not a verdict, for all five rows.
Not worked on: any MVP/Generate/Genie build, the five both-viewport row walks, D-33 cleanup (nothing created beyond walk result folders hz02smoke_* under /Workspace/Users/<me>/walks and installer run folder c98c104w15/v1.6.2-rc.9-dry, which belong to the existing App's folder).
--- hz02r1 continuation (19 Dec 2026) ---
HASH hash run 961228307303569 (my-aws, TERMINATED:SUCCESS) walk.log on App inspire-c98-c104w15 at 1440x900 and 1280x800: served assets assets/index-DCl4bUAC.js and assets/index-BHxzpTyg.css = built index-DCl4bUAC.js and index-BHxzpTyg.css (match), SETUP-SKIP_desktop PASS console=0 page=0 bad=none. Build = dry-run v1.6.2-rc.9-dry of dev 77dfb9587; REQ-1481..1485 are on origin/dev at febd13410 (verified by git log) and in this build.
MVP rebuild NOT submitted: the next step allowed it only if it updates an existing App. Publishing an MVP creates a per-user MVP App, no run of mine shows it updates an existing one, and the hard stop forbids creating Apps (all workspaces 100/100). Plus a build took 89 min. So REQ-232, REQ-241, REQ-247, REQ-250 and REQ-251 stay NOT-WALKABLE as above (no PASS claimed); they need an MVP-built App, which the coordinator must provide (an existing MVP App to update) or approve.
D-33 cleanup: nothing created in this session (no App, job, alert, dashboard or Genie space). No code changed, so no new fail-first test and no bundle/notebook checks apply.
Not worked on: any MVP/Generate/Preview/Readiness run, the five row walks (need a built MVP App).
--- hz02r2 continuation (19 Dec 2026) ---
HASH step already recorded by hz02r1 from run 961228307303569 (my-aws, TERMINATED:SUCCESS): served index-DCl4bUAC.js and index-BHxzpTyg.css = built, match. Re-confirmed only by reading that record; no new run.
MVP rebuild NOT submitted: publishing an MVP creates a per-user MVP App (forbidden, App limit 100/100); my-aws lists 23 inspire-c98-* Apps, none identifiable as an existing built MVP App to update. A new build also takes about 89 min and exceeds the 5 min wait rule (REQ-1481..1485 are on dev, 85 matching commits, so L-gen no longer blocks, but the App rule does).
REQ-232 NOT-WALKABLE no built MVP App exists; no PASS claimed.
REQ-241 NOT-WALKABLE no built MVP App exists; no PASS claimed.
REQ-247 NOT-WALKABLE no built MVP App exists; no PASS claimed.
REQ-250 NOT-WALKABLE no built MVP App exists; no PASS claimed.
REQ-251 NOT-WALKABLE no built MVP App exists; no PASS claimed.
D-33 cleanup: nothing created (no App, job, alert, dashboard or Genie space). No code changed, so no fail-first test or bundle checks apply.
Not worked on: MVP build, the five both-viewport row walks.
BLOCKED the five rows need an existing built MVP App (or approval to create one); the coordinator must provide it
