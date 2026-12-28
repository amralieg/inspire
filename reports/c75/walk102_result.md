BUILD origin/dev b72171276 (v1.6.2-rc.1 local build), installed with rc_install through the workspace installer on scratch App inspire-c76-walk102 (my-adp): https://inspire-c76-walk102-7405617889454112.12.azure.databricksapps.com, App RUNNING, no SP job active before install.
DISCOVER 🟡 launched through the wizard on 4 readable tables, serverless walk run 347311738246315 TERMINATED SUCCESS (rows J01-M01 PASS, 1440x900, 0 console errors, 0 4xx/5xx); Discover session 1797288508468686376 still RUNNING (1% at 2m), so no use case exists yet.
REQ-102_fixed BLOCKED live Measure walk not run: no finished use case yet. Code evidence at b72171276: the method question was removed by REQ-473 (lib/moneyParts.js MONEY_PARTS = currency, window, off; MeasureSettings lists currency, periods/statuses, off, KPI, hold back); the fixed/equation/figure/vibe picker has no UI. Expect FAIL or SUPERSEDED; not yet live-proven.
REQ-102_equation BLOCKED same as above.
REQ-102_figure BLOCKED same as above.
REQ-102_vibe BLOCKED same as above.
NOTE ledger row REQ-102 reads LIVE-PASS (RC2) but REQ-473 (Amr, 22 Nov) asked to remove the "How does your business measure the value of each record?" step; only the backend still accepts the methods (app/backend/test/c47I44Untested.test.js). Coordinator to decide SUPERSEDED vs defect.
HARNESS app/scripts/live_walk/measure102.mjs (untested): python3 submit_walk.py --profile my-adp --app <url> --base /Workspace/Users/<you>/walks journey.mjs ... then `measure102.mjs m102 --session 1797288508468686376 --vp desktop` and `--vp laptop` once Discover ends (journey --phase review --wait waits). Base path must start with /Workspace.
NOT WORKED ON: the 1280x800 walk, per-option screenshots, persistence after reload.
WAITING session 1797288508468686376 (Discover on inspire-c76-walk102, my-adp; walk run 347311738246315)
