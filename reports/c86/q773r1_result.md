# q773 result (REQ-773, base origin/dev 9510676c2)

REQ-773 ALREADY-ON-DEV 7e1259f64, 3dc8b65cb (formula bar under the title on every step and the story, all calculations kept). No source change needed (lines added/removed src 0/0, tests 0/0). Test app/frontend/test/ui/c33Wz2FormulaBar.ui.test.mjs: 10/10 pass on current dev. Earlier live PASS: c104w65 run 917355395439714 (my-gcp, 1440x900 and 1280x800).
Live re-proof on my-aws: dry-run build and install of origin/dev as scratch App inspire-c98-q773 started (log ~/c98w/q773/it/install.log).
Live re-proof on my-aws: dry-run build v1.6.2-rc.8 of origin/dev 9510676c2 done; installer run 282329435365196 submitted for scratch App inspire-c98-q773 (log it/install.log, folder c98q773). Previous q773 install never started (no log existed).
WAITING 282329435365196 my-aws when the installer run is SUCCESS, confirm App inspire-c98-q773 RUNNING, check served asset hash, walk REQ-773 formula bar at 1440x900 and 1280x800 (screenshots, 0 console errors), then delete the App, catalog schema and folder (D-33)
