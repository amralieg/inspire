# cr1317 result (REQ-1317, High: Records counted showed 0 in the Value wizard)

REQ-1317 ALREADY-ON-DEV a757eab20 (fix: Records counted shows Not set, never 0, while the record count is unknown), present on origin/dev febd13410. Test C86-VALUE-RECORDS0 in app/frontend/test/r594_valueModel.test.mjs: red on valueModel.js from a757eab20^ (pass 8, fail 1), green on dev (pass 9, fail 0). UI test c33Wz2FormulaBar.ui.test.mjs covers the FormulaBar label. noCompanyNames.test.js: pass 11, fail 0.
REQ-1317 ON-DEV: live walk PASS on both viewports, 1440x900 and 1280x800, build 5f7fced53 (q1317r4, commit 194fe0f1a), 0 console errors, no 4xx/5xx; label "Records counted" showed 300, not 0.
APP: none, no code change needed. No assets created in this run (D-33: nothing to delete).
Not worked on: no new live walk, no serverless run (node-suite CI hold).
DONE 75741a6f0
