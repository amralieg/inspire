c104w30 result (REQ-248, REQ-257, REQ-259, REQ-263, REQ-293)
Build v1.6.2-rc.9 dry-run of origin/dev d136a950c (leak scan 0 hits); install run 1018138193839942 on my-aws SUCCESS; App https://inspire-c98-c104w30-7474654331476930.aws.databricksapps.com (inspire-c98-c104w30); served assets index-BWby2VSo.js, index-BHxzpTyg.css
SETUP-SKIP PASS walk run 828175346176381: /api/defaults envSkipsSetupWizard=true, home shows no Setup Wizard text, 0 console errors, 0 page errors, 0 4xx/5xx at 1440x900 and 1280x800 (shots/SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png)
REQ-248 not yet walked (needs a built use case: alert recipients kept across a rebuild; the check is the installed build keeping the previous recipients, no UI-only surface)
REQ-257 not yet walked (needs a built entity-matching use case: Merge tab Unmerge, per-row Reopen, "Data refreshed" and "App published" lines)
REQ-259 not yet walked (needs a built use case with a side App: Genie Agent reads its implement-scope table)
REQ-263 not yet walked (needs the wizard Grouping step: one-value Grouping refused, Whole data runs with group_by=all)
REQ-293 not yet walked (needs a money-measure vibe rebuild on a peer-comparison use case)
Created so far (D-33 cleanup owed): App inspire-c98-c104w30; schema amr_ali_cat.c98_c104w30_fx (customers, orders copies); installer folder /Users/amr.ali@databricks.com/c98c104w30; walk folders under /Workspace/Users/amr.ali@databricks.com/walks (c104w30_*, c104w30j_*); grants to the walk identity and the App service principal on that schema; scratch settings ~/rcset_c104w30.json
Discovery launch walk 860535018051350 TERMINATED:SUCCESS (my-aws): all 12 rows PASS (J01..M01), session 1797626110870393398, Discover run 629840307992350 launched 20:35Z (still RUNNING at 20:44Z); walk folder /Workspace/Users/amr.ali@databricks.com/walks/c104w30j_20261218T203204Z
WAITING 629840307992350 my-aws when the Discover run 629840307992350 ends (session 1797626110870393398): run journey.mjs --phase review --session 1797626110870393398 on the App, then Build MVP and walk REQ-248, REQ-257, REQ-259, REQ-263, REQ-293 at both viewports
