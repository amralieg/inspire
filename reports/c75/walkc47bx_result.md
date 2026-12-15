# walkc47bx: finish walkc47b (REQ-800 vibe-adds-feature, REQ-C47-004), profile my-gcp
App https://inspire-c81-walkc47-8259555029405006.gcp.databricksapps.com (build v1.6.2 c7841cd1b). Discover run 630586483587197 TERMINATED SUCCESS (3 use cases, session 1797332987662926390).
PREREQ-discover PASS run 630586483587197 TERMINATED SUCCESS
PREREQ-build-mvp-wizard PASS walk runs 618994361469064 (dry, 4 pages) and 269851370211850 (pressed "All Good, Build it Now" on "Segment Customers by Region"), 0 console errors, 0 4xx/5xx. First dry run 785788252429479 hit "Permission Required" (App SP could not read source access policies); fixed by GRANT SELECT, MANAGE on the 3 scratch source tables to the App SP (own attempt, SUCCEEDED). New script app/scripts/live_walk/buildmvp.mjs.
PREREQ-mvp-build RUNNING job run 809420279887432 "go/inspire - MVP - AI012UC003 Segment Customers by Region - v1" (new App name inspire-walk-c47b-customer)
REQ-C47-004 NOT-RUN (both viewports): needs the built MVP App; no chip walk script exists in the repo yet.
REQ-800-vibe-adds-feature NOT-RUN (both viewports): same prerequisite; no vibe walk script exists yet.
Created, to delete (D-33) when finished: App inspire-c81-walkc47, App inspire-walk-c47b-customer, folder inspire_install/c81_walkc47 (my-gcp), schema amrali_cat_02._inspire_walk_c47b_ai012uc003, job(s) of run 809420279887432, walk folders /Workspace/Users/<me>/walks/c82_walkc47bx and c81_walkc47b, Discover run/session 1797332987662926390. Nothing deleted yet.
WAITING 809420279887432 when TERMINATED SUCCESS: open the MVP App inspire-walk-c47b-customer, write and run the chip walk (Ask chip "What happens to expected revenue if prices rise 5%?") and the vibe-adds-feature walk at 1440x900 and 1280x800 via submit_walk.py, then run the D-33 cleanup above
