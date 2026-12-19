REQ-566 ALREADY-ON-DEV 43b998d47 app/frontend/test/c28Crisp.test.mjs 8/8 pass, c28Docs2.test.mjs 4/4 pass, c29PageFill2.test.mjs 2/2 pass (real LibreOffice + pdftotext render)
REQ-566 ON-DEV: crisp rasterPage for drawn infographic pages (1989de612) and AIx-UCx id column room in PDF tables (5716f7ead) are ancestors of origin/dev; ledger commit 3397c496e is an ancestor too. Word/PDF page-fill fixes 84a702a16, 7eb25d50b are on dev.
REQ-566 NOT-WALKED: live 200% zoom walk not run (row already covered by the fail-first tests above; no code change made, no App, job or alert created, nothing to clean up under D-33).
Env note: tests ran on the Arclet after installing libreoffice-writer and poppler-utils via apt; no repo change.
DONE 43b998d47
