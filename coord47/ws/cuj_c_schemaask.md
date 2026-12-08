# WS-CUJ-C schemaask (F10, F11)

Id | Item | Branch | SHA | Status | Evidence
---|---|---|---|---|---
C47-CUJ-C-F10 | REQ-131 own-schema note names "you", not the App | lane/c47_cujc_schemaask | f29235ea640c3228f8a58f79143a2b33567957dd | FIXED (fail-first proven) | fail-before run 83981871252477 on ef1876da (`--uifile wizardOneDecision.ui.test.mjs`): "FAILED rc=1 ... REQ-131 C47-CUJ-C-F10: a refused CREATE SCHEMA asks for the grant for you..."; pass-after run 1112067623048473 on f29235ea: "TERMINATED SUCCESS"
C47-CUJ-C-F11 | create-schema 403 console error | - | - | BLOCKED (conflict, no change) | catalogAccess.test.js:403-406 (decided) asserts the refused CREATE SCHEMA is `status >= 400` with error /CREATE SCHEMA/; answering 200 needs that assertion edited. Frontend alone cannot hide the browser's 403 log. Needs a decision.
