# WS-CUJ-C schemaask (F10, F11)

Id | Item | Branch | SHA | Status | Evidence
---|---|---|---|---|---
C47-CUJ-C-F10 | REQ-131 own-schema note names "you", not the App | lane/c47_cujc_schemaask | 2207f925267c0bd5659be96ff37bef27741f020d | FIXED (fail-first proven) | fail-before run 83981871252477 on ef1876da (`--uifile wizardOneDecision.ui.test.mjs`): "FAILED rc=1 ... REQ-131 C47-CUJ-C-F10: a refused CREATE SCHEMA asks for the grant for you..."; pass-after run 233094185565735 on 2207f925 (go/inspire wording restored): "TERMINATED SUCCESS"; node --test ownSchemaGrant.test.mjs: pass 2 fail 0
C47-CUJ-C-F11 | create-schema 403 console error | - | - | BY DESIGN, NO CHANGE (D-CUJC-06) | a refused CREATE SCHEMA is a real workspace refusal pinned by catalogAccess.test.js:403-406; walk rows count the 403 as a justified expected 4xx
