# hz08 result (REQ-AUD-06, REQ-AUD-09, REQ-645, REQ-700-c27, REQ-757-c27)
Build: dry-run v1.6.2-rc.9 from origin/dev 77dfb9587, installer run 747134219611539 on my-aws SUCCESS, App inspire-c98-g595ar1 RUNNING (deployed 18:29:46Z).
REQ-645 PASS build 77dfb9587 App https://inspire-c98-g595ar1-7474654331476930.aws.databricksapps.com hash index-DCl4bUAC.js=index-DCl4bUAC.js (in built inspire-app.zip) viewports 1440x900,1280x800 shots reports/c86/shots/REQ-645_desktop.png,reports/c86/shots/REQ-645_laptop.png (walk run 972282455077248 my-aws; walk645.mjs raised the Permission Required dialog: Request access offered with a destination, no blame sentence in dialog or /api/access-request/check reason, console 0, 4xx/5xx 0; send button not pressed, it messages a real data owner)
REQ-AUD-06 NOT-WALKABLE needs three distinct sign-ins, only one identity exists; standing test app/backend/test/req_aud06_three_person_cuj.test.js on 77dfb9587 (landed 2e2943027): pass 1, fail 0
REQ-AUD-09 NOT-WALKABLE duplicate of REQ-515 (same end-to-end journey); the walk needs MVP build and generated-notebook jobs, barred by HARD STOP L-gen; no test run
REQ-700-c27 NOT-WALKABLE needs an LLM discovery run that leaves a role column unread (barred by L-gen); fix a8da2df4b on dev; app/agent/tests/unit/req700c27_signal_readout_test.py passes (with v263 file: 137 passed, pytest 9.2)
REQ-757-c27 NOT-WALKABLE the table is in the logfood tracking dashboard, not the Inspire App; fix 440755d60 (merged e539ea5eb); app/agent/tests/unit/v263_usage_report_tags_test.py passes (137 total); statement 6 SQL not run, main catalog not reachable here
D-33: App/job/dashboard created: none. Created and dropped schema amr_ali_cat.hz08_noaccess (own, scratch). Walk results folder /Workspace/Users/amr.ali@databricks.com/walks_hz08 left (not deleted: rm outside own folder).
Lines: +walk645.mjs (src/test script), no product code changed.
DONE 11bcf55a8
