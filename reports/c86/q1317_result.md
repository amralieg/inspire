# q1317 result (REQ-1317, High issue: Records counted showed 0 in the Value wizard)

REQ-1317 FIXED origin/dev 5f7fced53 already satisfied by a757eab20 (app: Records counted shows Not set, never 0, while the record count is unknown, C86-VALUE-RECORDS0; with 00de60308 and ab66e663d). Ledger row status on dev: DONE. No further code change needed. Test C86-VALUE-RECORDS0 in app/frontend/test/r594_valueModel.test.mjs: fails on valueModel.js from a757eab20^ (pass 8, fail 1), passes on dev (pass 9, fail 0). UI test c33Wz2FormulaBar.ui.test.mjs covers the FormulaBar label.
Live proof: dry-run release v1.6.2-rc.9-dry built from 5f7fced53 (leak scan 0 hits), installer job submitted on my-adp as scratch App inspire-c98-q1317, run 158065362436117, settings ~/rcset_q1317.json.
Walk (1440x900, 1280x800, 0 console errors, no 4xx/5xx, one screenshot per viewport): not yet done, waits on the installer run.
Created and to delete before DONE (D-33): App inspire-c98-q1317, workspace folder c98q1317 on my-adp, installer job run 158065362436117.

WAITING 158065362436117 my-adp when the run is SUCCESS, open App inspire-c98-q1317, walk the Value wizard Data step (Records counted shows Not set before the plan exists, never 0) at 1440x900 and 1280x800, then delete the App, folder and job and write DONE
