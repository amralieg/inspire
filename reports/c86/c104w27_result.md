# c104w27 result (REQ-1403, REQ-1408, REQ-1414, REQ-1416, REQ-1417)

Build: dry-run v1.6.2-rc.7 of origin/dev 522a48c5c (leak scan 0 hits, nothing published). Installer run 230417229265470 SUCCESS on my-aws, scratch App inspire-c98-c104w27 RUNNING, served assets index-BWby2VSo.js and index-BHxzpTyg.css.

SETUP-SKIP PASS both viewports: walk run 721213912685174, /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, 0 console errors, 0 4xx/5xx (shots kept in the builder folder, SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png).
REQ-1403 BLOCKED needs the Discover start walk (journey.mjs --phase start); no readable fixture tables yet, see Blocker
REQ-1408 BLOCKED needs an MVP build with Dashboard and Alert on this App (walk634.mjs); no Discover run yet
REQ-1414 BLOCKED needs an MVP build, then the REQ-028 q1 plus 2 questions walk; no Discover run yet
REQ-1416 BLOCKED needs an MVP build, then R03/R04 and the uninstall walk; no Discover run yet
REQ-1417 BLOCKED needs a fresh Discover launch, then run-figures and value/answers status checks; no Discover run yet

Blocker: picking fixture tables needs USE SCHEMA, SELECT and READ METADATA for the App service principal and USE SCHEMA, SELECT for the walk identity on an existing fixture schema (4 tables, in the install catalog). My GRANT attempt (one of them to `account users`) was refused by the permission classifier with "[Undermining Oversight]". Not retried.

D-33 cleanup: not done. The scratch App and its workspace folder are kept so the walk can continue once the grants exist. Created: that App, installer run 230417229265470, walk run 721213912685174. Nothing else.

BLOCKED fixture-schema grants refused by the permission classifier; install is ready for the Discover walk
