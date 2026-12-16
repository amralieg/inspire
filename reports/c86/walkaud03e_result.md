# walkaud03e result (REQ-AUD-03 data-access matrix cells, continues walkaud03d)
Cause of the 8 red rows in walkaud03d: FIXTURE, not the App. The tables endpoint lists as the signed-in person; the walk user held USE SCHEMA only, so Unity Catalog returned no tables (no BROWSE, no SELECT). API as owner returned all tables correctly. Fix: GRANT BROWSE ON CATALOG <fixture> TO account users (what a normal workspace gives people). No assertion changed, no App code change, no test change.
Build v1.6.2-rc.0 (dev e30ea6e91 content), App https://inspire-c90-walkaud03c-8259555029405006.gcp.databricksapps.com, served bundle index-B89Kfxt_.js, wizard skipped, 0 console errors, 0 page errors, 0 4xx/5xx. Clicks: Get Started, Start New Discovery, Business Name, Next, Discover path, Next, Let me choose, expand catalog, expand schema. Shots in reports/c86/walkaud03e_shots/.
REQ-AUD-03_c1_desktop 1440x900 PASS , run 184691511565099, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c1_desktop 1440x900.png
REQ-AUD-03_c1_laptop 1280x800 PASS , run 184691511565099, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c1_laptop 1280x800.png
REQ-AUD-03_c2_desktop 1440x900 PASS , run 244447222516126, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c2_desktop 1440x900.png
REQ-AUD-03_c2_laptop 1280x800 PASS , run 244447222516126, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c2_laptop 1280x800.png
REQ-AUD-03_c3_desktop 1440x900 PASS , run 245357595945884, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c3_desktop 1440x900.png
REQ-AUD-03_c3_laptop 1280x800 PASS , run 245357595945884, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c3_laptop 1280x800.png
REQ-AUD-03_c4_desktop 1440x900 PASS , run 638983474245043, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c4_desktop 1440x900.png
REQ-AUD-03_c4_laptop 1280x800 PASS , run 638983474245043, shot reports/c86/walkaud03e_shots/REQ-AUD-03_c4_laptop 1280x800.png
Note (not worked): schema c4_inaccessible shows 'go/inspire cannot read this yet' while its open_events table shows Accessible (App holds table-only SELECT); it matches the fixture, no row asserts it.
Cleanup (D-33), deleted: App inspire-c90-walkaud03c (DELETING), catalogs aud03c_fx and aud03c_ins, workspace folders inspire-install-c90-walkaud03c, walks_c90d, walks_c90e, /Shared/inspire-c90-walkaud03c, draft release scratch-c90_walkaud03c-fb360c574.
NOT deleted: remote branch scratch-build/c90_walkaud03c (the push --delete was denied by the permission classifier; not retried). Local folders /home/amr.ali/c90/walkaud03c, walkaud03d, walkaud03e kept for the coordinator's sweep.
DONE c5cc8c3f35
