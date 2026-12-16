# walkdevr1b (REQ-574, REQ-620), my-gcp
Finding: install run 796273237351785 (dev 22b3898d0) FAILED, not SUCCESS: "App compute did not reach ACTIVE after 5 minutes (still STARTING)" at inspire_setup.py step_create_app_and_find_sp:1456 (platform start delay; the compute is ACTIVE now). App inspire-c91-walkdevr1 exists, not deployed.
Action: rebuilt release v1.6.2-rc.9 stamp from current origin/dev 311138b66 (zip + manifest re-imported into folder inspire-install-c91-walkdevr1, assets tar reused: assets unchanged), resubmitted installer run 451203918271956 (my-gcp).
REQ-574 BLOCKED not walked yet: install running, run 451203918271956
REQ-620 BLOCKED not walked yet: same dependency
Created (D-33, delete at the end): App inspire-c91-walkdevr1; workspace folder inspire-install-c91-walkdevr1; schema amrali_cat.c91_walkdevr1_fx; walks/w91d_* folders to come; the App's Discover job; serverless job 219551744106483 (assets copy).
NEXT: when run ends and App is RUNNING with wizard skipped: journey.mjs --phase start --tables amrali_cat.c91_walkdevr1_fx.customers,orders,shipments, --phase review --wait, journey_docs.mjs --session <id> at 1440x900 and 1280x800, then D-33 cleanup.
WAITING 451203918271956 install of inspire-c91-walkdevr1, then Discover start, review, journey_docs, cleanup
