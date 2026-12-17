# ft44 result (verdicts against origin/dev c707eb7af; no live walk, per brief)
REQ-558 ON-DEV 2695d8fec (c28_nodate, implementRoutes.js:2825,3051,3459) test: backend/test/c28NoDateValue.test.js + c25NoDate.test.js, 25/25 pass with c25DemoRecord.test.js. Ledger text still says "not on dev": stale, update to ON-DEV.
REQ-559 ON-DEV agent PDF/PPTX generators (frontend/src/lib/docgen/agentPptx.js, strategyDoc.js uses the agent PDF generator) test: frontend c25AgentPdf, c25AgentPptx, c25DocPanel 28/28 pass; c34Req593fPptx 22/22 (with c26Regen). View/download in place not re-verified without a walk.
REQ-560 STILL-OPEN demo re-record code path is on dev (backend/test/c25DemoReplay.test.js 5/5 pass; recorder c25DemoRecord pass) but "refresh the demo, add use-case values/docs, embedded app, looks like the real one" needs a re-recorded showcase on the current build plus a walk; last showcase commit 3ada78559 restored older demos. First file: backend/showcase (re-record) via app/backend/lib/showcaseRecord.js.
REQ-561 ON-DEV business-only doc panel content with value story slides: test c25DocPanel + c25AgentPptx (28/28 pass above), c27BusinessOnly.test.mjs exists. Technical detail is REQ-751, separate.
REQ-562 ON-DEV 5911f2fef (UseCaseRow.jsx:58, ValueBulkBar.jsx:14 'Re-generate docs') test: frontend/test/ui/c26Regen.ui.test.mjs 22/22 pass (with c34Req593fPptx).
No code changed, no assets created (D-33: none to delete). Ledger rows 558-562 still read "not on dev"; coordinator should update.
DONE c707eb7af
