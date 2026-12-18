# c104w42sr3 result (continues c104w42sr2) (REQ-554, REQ-561, REQ-563, REQ-564, REQ-566)
Build: dry-run v1.6.2-rc.1 of origin/dev 01c6a96414a1, my-aws, scratch App inspire-c98-c104w42s (schema in an existing catalog; no catalog created).
Installer run 1018825737206429 on my-aws (submitted 21:17:55Z).
Rows not yet walked: REQ-554, REQ-561, REQ-563, REQ-564, REQ-566.
Installer run 1018825737206429 TERMINATED SUCCESS (my-aws); App inspire-c98-c104w42s RUNNING, served assets index-BWby2VSo.js and index-BHxzpTyg.css.
SETUP-SKIP PASS desktop 1440x900 and laptop 1280x800: walk run 1014342667073206, /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png.
Fixture: the App service principal got USE CATALOG, USE SCHEMA, SELECT, READ METADATA and the walk identity USE CATALOG, USE SCHEMA, SELECT on an existing fixture schema (no catalog created).
Discover start walk (journey.mjs --phase start) submitted: run 98551215782327 (a duplicate submit, run 422081321246534, was cancelled).
Start walk run 98551215782327 TERMINATED SUCCESS (my-aws): 14 start rows PASS at 1440x900 (J01..W09, M01), 0 console errors, 0 4xx/5xx, assets index-BWby2VSo.js and index-BHxzpTyg.css (= installed build); results in /Workspace/Users/amr.ali@databricks.com/walks/c104w42sr1start_20261218T213144Z.
Session id 1797629637307520967 (App https://inspire-c98-c104w42s-7474654331476930.aws.databricksapps.com); Discover run 146256665005941 on my-aws still RUNNING (started 21:34Z); the five rows need its use cases and documents.
REQ-554 REQ-561 REQ-563 REQ-564 REQ-566 not yet walked.
c104w42sr3: Discover run 146256665005941 TERMINATED SUCCESS (my-aws). Submitted three walks on session 1797629637307520967: review desktop run 835123336334206 (results /Workspace/Users/amr.ali@databricks.com/walks/c104w42sr3rev_20261218T220833Z), review laptop read-only run 832276677890198 (.../c104w42sr3revl_20261218T220857Z), documents walk run 436445239243994 (.../c104w42sr3docs_20261218T220923Z).
Rows REQ-554 REQ-561 REQ-563 REQ-564 REQ-566 not yet walked.
WAITING 835123336334206,832276677890198,436445239243994 my-aws when they end: export the three result folders, record one PASS/FAIL line per REQ (554 nudge, 561, 563, 564, 566) at 1440x900 and 1280x800, then D-33 cleanup of App inspire-c98-c104w42s via owned_cleanup.py and DONE
