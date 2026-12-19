# wk14 (REQ-338) result
Build: dry-run v1.6.2-rc.4 from origin/dev f45dcc13f (>= 4ca26f988, has REQ-1419 and REQ-1481..1485); wheels via internal pypi-proxy.
Prior builders on REQ-338 (g338, g338r2, cr338, q338g7, v338*): none completed a both-viewport walk with served hash = build. REQ-338 is a CI-suite row (frontend 11, shell 1, backend 2 failures at int2 bc560db90), not a UI flow.
(continuing from wk14 WAITING 418268392480964 TERMINATED:SUCCESS on my-aws)
REQ-338 (interim, build from dev f45dcc13f): App inspire-c98-g595ar1 on my-aws RUNNING, deployment SUCCEEDED (installer run 418268392480964); built entry asset index-Cvo2vtHT.js (bundle_20261219_193133/frontend/dist/assets). Backend suites implementWizard.test.js + permissionWhyText.test.js: 96/96 pass locally. Shell answerLabel.test.mjs pass; data.test.mjs and money.test.mjs need playwright (not installed on this worker).
WAITING 0 my-aws served-hash probe (probe800.mjs) submitting; next: read probe.json assets, compare to index-Cvo2vtHT.js, then write final lines
