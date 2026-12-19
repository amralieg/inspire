# yreq600 result (REQ-600)
Step 1: origin/dev already satisfies REQ-600 (c82251823 Standard Discovery default, 9bceb54d2 same steps both paths, 600fef800 shared component tree; dev f039e503e). No code change (src 0/0, tests 0/0).
Step 3 live proof, my-aws, scratch App inspire-c98-q600 (build v1.6.2-rc.9-dry from dev f039e503e), walk run 623816228812842 (choose pass, rc=0), assets index-DI01s6Qu.js / index-BHxzpTyg.css served.
- REQ-600 PASS desktop 1440x900: steps start>path>data>tree>links>filters>domains>review; Advanced not in the happy path; Standard default; Classify has Included (3) / Excluded lists with Select all / Deselect all each; moved a table out and back in; progress bar with counts on Classify (2 of 2, 3 of 4, up to 100); 0 console errors, 0 page errors, 0 4xx/5xx. One aborted request POST /api/run/check (net::ERR_ABORTED, navigation cancel, not a 4xx/5xx). Shot shots/REQ-600_desktop.png.
- REQ-600 PASS laptop 1280x800: same 8 steps, same Classify checks, 0 console errors, 0 failed requests. Shot shots/REQ-600_laptop.png.
Not walked this pass: the "Let inspire find" path (covered by the rc.8 walk c104w51r8, same 8 steps); the walk's results.json rows list was empty, the verdicts come from evidence.json.
D-33 cleanup: App inspire-c98-q600 delete issued (state DELETING), installer job 786837778375705 deleted, workspace folders c98q600 and c98q600walk deleted, schema grants on amr_ali_cat_02.ipl revoked (one principal already gone with the App). Left: catalog-level USE CATALOG grants on amr_ali_cat_02 (not distinguishable from pre-existing grants).
REQ-600 PASS f039e503e (already on dev; live my-aws proof above)
DONE f81cf1d32
