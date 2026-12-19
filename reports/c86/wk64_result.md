# wk64 (REQ-751, REQ-752-c27, REQ-754-c27)
Build: dry-run v1.6.2-rc.9 of origin/dev f8b593a78 (plus walk specs walk752.mjs, walk754.mjs), installed on my-aws onto existing App inspire-c98-c104w74s6 (installer run 768795121941077 SUCCESS), App RUNNING, built asset index-LnQVPQbl.js.
REQ-754-c27 FAIL (walk run 338518037588195, session 1797652341675881930): 0 deep value panels on 2 cards; that session was discovered by an older build, so a new discovery was launched from this build: session 1797713739161910297, discover run 12724845924890 (my-aws).
REQ-752-c27 pending: first walk (run 170995842944501) was a walker bug (use case id not read from the page), fixed in walk752.mjs, re-walk submitted.
REQ-751 pending: docs walk needs the discovered session and CAN_MANAGE on the walk folder (granted).
WAITING 12724845924890 my-aws when it ends: re-run walk754.mjs, walk752.mjs and journey_docs.mjs (--grant-folder the walk base) on session 1797713739161910297
