REQ-595b ALREADY-ON-DEV 3cf2a58aa (code, reviewFigures.js runFigureParts counts only live MVPs, failed builds named "N builds stopped") + 32f370b41 (test): app/backend/test/reviewFiguresUi.test.js, 8 pass 0 fail on origin/dev fe8591650; noCompanyNames.test.js 11 pass 0 fail.
REQ-595b PASS fail-first proof: reviewFigures.js from 3cf2a58aa^ with dev's test = 7 pass 1 fail (assertion "a started MVP that is not live is not counted as built"); restored, dev = green. No code change needed, no new test needed (two-failed-builds case already at test line 75).
REQ-595b NOT-WALKED live proof: HARD STOP D-C109-1 (no App creation), no App named in the row evidence; earlier c104/wkx6r9 walks recorded PASS on dev.
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
DONE f1c1c1463
