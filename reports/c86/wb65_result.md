# wb65 result (dev 484920d7a)
REQ-1146 NOT-WALKABLE 484920d7a none none walk-script probe fix (boundSql in app/scripts/live_walk/walk634.mjs:13, e9ef235e3); MVP build generates no dashboard; proof: test "REQ-1146 T-DASH-01" fails on e9ef235e3^ and passes on dev (builder h1146, not re-run here)
REQ-1168 NOT-WALKABLE 484920d7a none none test-only fix (d8241c422); c32Stab2 6/6, hostedRun 29/29, req593a tests pass on dev locally (builder q1168, not re-run here); serverless node CI is on hold (REQ-1471)
REQ-1175 NOT-WALKABLE 484920d7a none none Governor 06 operations directive (ledger line 1487), no product behaviour or code site; recommend closing as an operations directive (builder h1175)
REQ-118 NOT-WALKABLE 484920d7a none none agent-side fix 6bccea573; rc14_key_measure_test.py 3/3 (builder h118); no UI path yields a 0-row key-measure proposal
REQ-1179 PENDING 484920d7a none none walkable (Documents infographic row, 1440x900 and 1280x800); needs installed build plus a completed use case with an infographic
Install: scratch App inspire-c98-wb65, release v1.6.2-rc.9 dry-run of dev 484920d7a, catalog amr_ali_cat
WAITING 259490034622650 my-aws installer run: when SUCCESS get the App URL, confirm no SP job running, check served asset hash, then start a discovery run (journey.mjs --phase start) and walk Documents for REQ-1179
