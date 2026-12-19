# yreq473 result (REQ-473: value dialog, no By group, no movement options, no old measure question)
REQ-473 FIXED-ON-DEV 3814bbfd0 origin/dev already satisfies the row (landed in f5910c4cd, c19831781, 7d155e008, ca25d932f, 3f8e42065, 3c086d086). Closing grep over app/frontend/src for "measure the value of each record", "By group", "movement": 0 UI strings; the 4 remaining hits are code comments (moneyParts.js, implementWizard.js, measureSettings.js) and an unrelated "columns by group" comment (GenerateDocsPages.jsx). No product change made: 0 src lines added/removed.
Added to this branch (tests only, +46/-0 net from the two cherry-picked commits): app/scripts/live_walk/walk473.mjs, the live walk from q473f5r2 (not yet on dev).
LIVE PROOF (earlier build, not current dev): REQ-473 PASS 1440x900 and 1280x800 on my-gcp, build index-9XmiZQHy.js (v1.6.2-rc.7 from 5f7fced53), walk run 983489681807113, 0 console errors, no 4xx/5xx (q473f5r2, branch origin/scratch/c98_q473f5r2).
GAP: since 5f7fced53 dev changed CalculateValueDialog.jsx (macro step always rendered) and StepMacro.jsx (REQ-774 sources button); neither reintroduces a banned string (grep above), but the live walk was NOT re-run on current dev.
LOCAL TESTS: not run; app/frontend has no node_modules here and the serverless node-suite hold (D-G13-14) is in force. Node suites to be proven by GitHub CI on this branch (not yet cited).
D-33: nothing created in this session (no App, job, alert, dashboard, Genie space).
DONE 28135174d
