REQ-441a ON-DEV: BUILT e7219e651 is an ancestor of origin/dev 43b998d47. app/frontend/src/lib/valueBulk.js sets VALUE_BULK_WORKERS = 4 and runBulk defaults concurrency to it; valueBulkRun.jsx calls runBulk without overriding it. Pin test app/frontend/test/c47pin_REQ-441a.test.mjs passes 1/1 (six use cases: four start together, peak 4, rest follow). app/scripts/live_walk/test/walk441a.test.mjs passes 2/2. app/backend/test/noCompanyNames.test.js passes 11/11. Earlier live walk: q441ar6 REQ-441a PASS at both viewports (dev commit 48199d993).
REQ-441a NOT-RUN: app/frontend/test/ui/c65wk1_REQ-441a-443.ui.test.mjs needs backend deps (express) and a browser, absent on this builder; no new live walk (not needed, the row is already walked).
APP none (no code change needed; no new test needed, the pin test covers it).
Created assets (D-33): none.
DONE_PLACEHOLDER
