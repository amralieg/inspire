# c104w64r4 result (REQ-668, REQ-670, REQ-671), continues c104w64r3
ON DEV (not redone, from reports/c86/ft13_result.md): REQ-668 49bf00075 (one page per use case) + b552257be (domain separator page and one-page summary); REQ-670 f13f73c84 (Filter rows by column removed from Implement data step) + fail-first cc249ead8; REQ-671 is a coordinator process rule (no code), its hand-over-table half is REQ-760-c27.
BUILD dry-run v1.6.2-rc.9 of a02fed1a7 built on worker, leak scan 0 hits; scratch App inspire-c98-c104w64 on my-gcp, existing catalog c98_wk8_inst (settings ~/rcset_c104w64.json on this Arclet).
INSTALL submitted: installer run 532476354854065 on my-gcp, App inspire-c98-c104w64.
INSTALL run 532476354854065 TERMINATED:SUCCESS on my-gcp; App inspire-c98-c104w64 RUNNING, deployment SUCCEEDED, ACTIVE.
WALKS submitted on my-gcp: smoke 635051778180103; walk670 pending.
SMOKE run 635051778180103 on my-gcp: TERMINATED:SUCCESS, 8/8 HOME rows (desktop, laptop, wide, phone x light, dark) PASS, status 200, console 0, page errors 0, 4xx/5xx 0; App inspire-c98-c104w64 RUNNING. Served asset hash vs build: not yet compared.
WALK670 submitted: run 16056611298613 on my-gcp (REQ-670 Build wizard Data step).
WALK670 run 16056611298613 FAILED on my-gcp (product OK, walker bug): the walker opened the read-only demo route, which shows Open MVP and no Build MVP button (screenshot of REQ-670_desktop), so the click timed out; console 0, page errors 0, 4xx/5xx 0. Root cause in app/scripts/live_walk/walk670.mjs: fixed to open a finished run of the App itself (sessions API), prints the session list.
WALK670 resubmitted: run 367189657244854 on my-gcp (a second timed-out submit may have started one duplicate run).
REQ-670 PASS walk670 run 367189657244854 on my-gcp (build v1.6.2-rc.9 of a02fed1a7, App inspire-c98-c104w64): opened a finished run of the App, clicked Build MVP, Data step ("Step 3 of 8 Source tables") shows no "Filter rows by column"/"Load values"/"Row filter"; rows REQ-670_desktop (1440x900) and REQ-670_laptop (1280x800) PASS, console 0, page errors 0, bad responses empty; screenshots in the run's workspace folder walks/c104w64r3w670.
REQ-671 BLOCKED coordinator process rule, no App surface and no code (AMBER on an explicit Amr ask re-queues a builder the same day); the hand-over-table half is REQ-760-c27. Nothing to walk.
