# cr593g2 result (REQ-593g-2, branch scratch/c98_cr593g2, base origin/dev fe8591650)

REQ-593g-2 ALREADY-ON-DEV 8661905cd app/frontend/test/c34Req593f.test.mjs (g7), c34Req593fPptx.test.mjs, c25DocPanel.test.mjs: 38 pass / 0 fail on origin/dev fe8591650 (node 24, 3 files).
REQ-593g-2 ON-DEV: PDF use case page carries the projection (agentPdf.js cardPage; crowded page shrinks lists first), PPTX slide draws the Year 1-3 projection chart and bar labels (agentPptx.js, test c34Req593fPptx "REQ-593g-2").
Fail-first check: with agentPdf.js restored to 8661905cd~1, test g7 FAILS (pass 10, fail 1); on dev it passes.
Live walk (c104w95r12, my-gcp run 133486516930142, 1440x900 and 1280x800): REQ-593g-2 PASS, evidence on dev at commit f5c3c4f4c (reports/c86/evidence_c104w95r12/pdf_text_out.txt); the PPTX part PASS in c104w95r6 (8661905cd). Ledger row on dev still reads OPEN, to be flipped by the coordinator.
noCompanyNames.test.js: run from app/, 11 pass, 0 fail. No code change, so no notebook regeneration and no frontend build. No Apps, jobs or other assets created by this builder (D-33: nothing to clean). Lines added/removed: src 0/0, tests 0/0.
NOT being worked on: nothing else.
DONE 9bc75e50b
