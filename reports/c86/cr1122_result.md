# cr1122 (REQ-1122)

REQ-1122 ON-DEV PASS: no code change needed. The code half of the row (a source the App or person cannot read is refused before the build, with the grant named, and a not-yet-created source schema never blocks) is already on dev 43b998d47 and pinned by existing tests. No commit on dev names REQ-1122; the pinning tests carry REQ-037, REQ-418 and REQ-456. Local run on dev 43b998d47: appReadsFirstRun.test.js, c47SourceGrantRows.test.js and preflightParity.test.js give 21 tests, 21 pass, 0 fail. noCompanyNames.test.js passes.
REQ-1122 NOT-WALKED: the other half of the row (walkmvp1b walk user lacking read grants on the demo source schema, and a builder GRANT refused by the safety check) is a walk-environment grant step, not an app defect. A refused GRANT is not something a code change clears; it stays in amr-asks Step 4. No live walk was run (brief: my-aws only, never create an App).
APP n/a (no code commit). Nothing created, so nothing to delete under D-33.
Lines added and removed: src 0/0, tests 0/0.

DONE 431b0abe8
