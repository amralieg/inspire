# c131 batch 1 (c130b16)
RUN NOT SUBMITTED. Reason: walkbatch1.mjs is not written (see below); no run id exists. The 07:00Z target is missed.
REQ-002 correction: backend/test/implementWizard.test.js "one helper writes every A, B and C list on the wizard and the Build page, and use cases past three are counted" (line 1893) fails here with ERR_MODULE_NOT_FOUND: Cannot find package 'react' imported from frontend/src/lib/progressView.js. The cause is the frontend node_modules missing on this worker, so it is NOT a product finding and NOT a High issue. Same for REQ-241 implementLiveVersion.test.js line 17. Both need a run where frontend deps are installed (serverless or GH CI) before they count as red or green. My earlier map_b16.tsv wording "a real red on dev" was wrong and is corrected.
walkbatch1.mjs not written: of the 20 rows with walk needed=yes, only REQ-199/331/067 have a walk plan (067 script done: walkreq067.mjs, 331/199 have no script); rows REQ-004/008/011/012/1540-1543/1546/1550-1552/302 have no existing walkreqNNN step to reuse, so a one-file batch would need about 17 new behavioural steps; a text-presence stub is forbidden, so I did not write one.
Target App: my MVP build 973336442799674 (my-aws) is still RUNNING; App inspire-walk-c130b4 (installer-built, owned by c130b4) is the walk target for 1536/1540-1546.

## Run 1 (walkbatch1.mjs, 577de92c4)
Run id: my-aws 965706116854791
Results folder: /Workspace/Users/amr.ali@databricks.com/walks/c131-batch1_20261221T062819Z
Args: --session 1797828993696447884 (MVP steps BLOCK until the MVP run 973336442799674 publishes)

## Run 2 (walkbatch1.mjs, 585297dfa)
Run id: my-aws 244141738971106
Results folder: /Workspace/Users/amr.ali@databricks.com/walks/c131-batch1_20261221T064514Z
Args: --session 1797828993696447884 --baseline-min 0 (REQ-1535 stays UNPROVEN: no baseline)

### Run 2 result (244141738971106): 7 PASS / 25 rows
PASS: REQ-1550, 1551, 1542, 1546, 248, 079 (+1 per the tsv). FAIL, walk prerequisites missing (honest BLOCKED, not product bugs): no published MVP App on the walk App for REQ-008/011/012/241/302/1151/1228/1394 and no session with a use case for REQ-002/004; REQ-067 needs --table/--amount/--currency/--date/--warehouse; REQ-199/331 need --grouping; REQ-1477 no readiness preview runs in 6 h; REQ-1552 every use case already has a value; REQ-1535 needs a baseline (--baseline-min).
Product-bug candidate: REQ-1543 Monitor heading is "Monitor" while the run name is "Live walk Use Cases Catalog" (suggested severity Medium). REQ-1540 reached 1 wizard step and REQ-1541 could not reach the Review & build value panel (walk or product, unproven).
Inputs needed (amr-asks): a session with a published MVP App, the REQ-067 fixture args, the grouping label, a baseline.
