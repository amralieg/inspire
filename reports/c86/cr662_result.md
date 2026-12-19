REQ-662 ALREADY-ON-DEV ae94a6907 app/frontend/test/ui/fx114GenerateDocsWizard.ui.test.mjs (W6, W6b: 2 pass, 0 fail), app/frontend/test/c43DocInfo.test.mjs (3 pass, 0 fail)
REQ-662 ON-DEV: ae94a6907 asks the infographic picker once (GenerateDocsPages.jsx LayoutStepPage, GenerateDocsDialog.jsx); fail-first tests 5f44bc305 (W6, W6b) and c43DocInfo; run on origin/dev 4490d0130 with node 24.
NOT-WALKED: no live walk needed, the real-UI tests click Next and assert each click changes the page. No code change, no App, job or alert created.
DONE 1debd2c20
