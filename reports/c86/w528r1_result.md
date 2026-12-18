# w528r1 (REQ-528 live walk), profile my-adp
build: dry-run release v1.6.2-rc.9 of origin/dev a60e0f6e9, installer run 630362483002240 my-adp SUCCESS, scratch App inspire-c98-w528
REQ-528a PASS Setup wizard skipped: App opened at / on the landing page (no Setup step bar) at 1440x900 and 1280x800; 0 console errors, 0 page errors, 0 4xx/5xx; walk run 8541181273669 my-adp; screens reports/c86/shots/REQ-528_1440x900.png and REQ-528_1280x800.png; walk script app/scripts/live_walk/walk528.mjs
REQ-528b BLOCKED Build wizard storage step (no radio, read-only storage line) not walked: the fresh scratch App has no finished discovery session, so Build MVP is unreachable; needs a discovery run (journey.mjs --phase start with fixture tables granted to the walk SP and App SP), then `walk528.mjs w528r1 -- --session <id>`. Served asset hash not recorded.
Left running (not cleaned, D-33 pending until 528b is walked): App inspire-c98-w528, schema and workspace folder c98w528 on my-adp, walk output folder /Workspace/Users/amr.ali@databricks.com/walks/w528r1_20261218T090318Z
BLOCKED REQ-528b needs a finished discovery session on inspire-c98-w528 (no fixture tables or discovery run yet)
