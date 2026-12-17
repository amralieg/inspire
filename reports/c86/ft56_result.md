# ft56 result (REQ-629 REQ-630 REQ-631 REQ-632 REQ-633), base origin/dev c707eb7af, no source change needed
REQ-629 ON-DEV 7ef44fd8b (tags on run jobs), a7e439de3 (once per terminal run), 97c11c01c (refresh on value save). Tests: backend/test/runValueTags.test.js, req629PollRefresh.test.js, c50TagsPreserved.test.js: 9 pass, 0 fail. Not live-walked.
REQ-630 ON-DEV 56c35f369, 527e475d4, e646aa8cb (three aligned StatBox boxes, Runs band, sort). Tests: frontend/test/ui/gr1StatBox.test.mjs, c29RunCard.ui.test.mjs: pass (with the other ui files below 29 pass, 0 fail). Not live-walked.
REQ-631 ON-DEV a7fbc59a9, 1d2bcf96d, 26d643f69 (value red, discovery cost green, score blue; xlsxDoc.js and infographic model use METRIC_HEX). Tests: frontend/test/gi6Brand.test.mjs, cujb_exportColors.test.mjs, cujb_xlsxColors.test.mjs, req631SavedGreenBox.test.mjs: gr1/gr4/gi6 run 15 pass, export colour run 10 pass, 0 fail.
REQ-632 ON-DEV f84dff0a1, 69842dcf8 (run Download menu: Catalog Excel, Strategy PDF, PowerPoint). Tests: frontend/test/gr4RunDownload.test.mjs plus test/ui/gr4RunDownload.ui.test.mjs: pass.
REQ-633 ON-DEV 26d643f69, 5d253656f (status chips Running/Queued/Deferred/Done/Failed/Cancelled in RunsPage.jsx STATE_LABEL, documents count per run). Tests: frontend/test/ui/c52RunsStates.ui.test.mjs, c29RunCard.ui.test.mjs: pass (29 pass, 0 fail across the three ui files).
Not worked: live walk of any row (a later walk builder does that); the ledger rows stay OPEN until that walk. No App, job, alert, dashboard or Genie space created. No destructive step skipped.
DONE 7fda01237
