# ft37 result (builder run on origin/dev ba73e79be; no code change needed, all five rows already on dev; live walks left to the walk builder)
REQ-485 ON-DEV 58ff416f9 (plain below-bar reason), bc60053a1 (FX-87 merge: one value CTA, pencil); tests: agent/tests/unit/fx87_below_bar_text_test.py 2 passed; frontend test/fx87BelowBarReason.test.mjs 2 pass; test/ui/fx87CardValueCta.ui.test.mjs (1280 and 1440) + fx87RenamePencil.ui.test.mjs 4 pass total. Not live-walked.
REQ-487 ON-DEV 805c32ad5 (AllRunsValuePanel renders the number only); test/ui/valueAllRunsPanel.ui.test.mjs 9 pass (includes "no per-run table"). Not live-walked.
REQ-502 ON-DEV 71dab15a4 (installer gives the users group CAN_USE on the App); installer/test/test_app_users_access.py 4 passed. Earlier live proof in ledger; no non-admin login available.
REQ-510 ON-DEV L1-L6 declutter commits (ad02e6e18, ed00f9dbd, c4d1a9766, ed528bdca ...); test/ui/req510L2StartDeclutter + req510L5ReviewDeclutter + req510NoFunctionLost 22 pass (L1, L3, L4, L6, ScrollBack test files exist, not re-run here). Not live-walked.
REQ-511 ON-DEV designs built (Monitor, Review, full width, value map; beb34a65b, dfe008a16); test/ui/req511Monitor + req511Review + req511FullWidth 31 pass. Not live-walked.
Created resources: none (no Apps, jobs, dashboards or Genie spaces). Skipped: nothing destructive.
DONE ba73e79be
