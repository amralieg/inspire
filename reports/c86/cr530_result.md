# cr530 (REQ-530 umbrella, UX "love the app")
REQ-530 ALREADY-ON-DEV 5bd6182c1, 12c12d048, b477d4c4d (one run total across header, Executive summary and value map; chart above prose; summary, tiles, value map order) tested by app/frontend/test/c44ExecSummary.test.mjs (12 pass, 0 fail, incl. "REQ-530: the opportunity line uses the run total, not a raw sum") and app/frontend/test/c66Wave812Labels.test.mjs (6 pass, 0 fail), run on origin/dev 4490d0130.
No new code or test: dev already carries the REQ-530 tagged fixes and a test for each.
NOT CLOSED BY THIS ROW: REQ-530 is an umbrella; lanes REQ-531 and REQ-534 are In Progress, REQ-532, REQ-533, REQ-535 and REQ-536 are Not Done in the ledger on dev, and the last live walk (c104w39r3, run 33749177812736) was FAIL for REQ-530 because no generated App could be built. Closing the umbrella waits on those lane rows.
NOT-WALKED: no live walk in this session (nothing changed; Build MVP App not available).
DONE a05ad2ce0
