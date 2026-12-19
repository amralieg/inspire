REQ-AUD-17 ON-DEV: fix 6a2e1a4b9 (CLAUDE.md "ETA (REQ-AUD-17)" rule in the Live walks section) is on origin/dev 43b998d47; test app/backend/test/repoLedger.test.js "CLAUDE.md live-walk section states what an ETA means": 4/4 pass on dev; with CLAUDE.md from the parent of the fix (6a2e1a4b9^1) the same file gives 3 pass, 1 fail (red), so it fails before and passes after. app/backend/test/noCompanyNames.test.js 11/11 pass.
No agent or UI change, so no notebook regeneration or frontend build. No App, job or dashboard created. NOT-WALKED (rule row, live-walked earlier in c104w108r2).
APP none (no code commit needed)
DONE be24b0b38
