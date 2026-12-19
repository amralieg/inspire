# yreq595 result (continues yreq595d, q595*, wkx6r9) (REQ-595)

REQ-595 FIXED 327664c63 (origin/dev, no code change needed). All five parts are already on dev: 595a/595b 8ff8bfcd2 (value sort puts missing values last; MVP count holds only built MVPs) and cf30261f7 (phone Sort by select); 595c/d/e 725e2e8cf and f4e4dcde3 (one failed-card choice set, one Report issue dialog that copies on open with Copy + Open GitHub, error kept in the report, deny-list scrub); pins 389411987.
Closing grep: grep -rIn "Copy diagnostics\|copyDiagnostics" app/frontend/src app/backend returns no hit.
REQ-595b PASS: live walk wkx6r9 (merged to dev, 32725cdd4). REQ-595a/c/d/e NOT-WALKABLE here: they render only on a built use case; the earlier probe (q595dr4, run 32763015348327, my-gcp) reached only the landing page. Not re-installed this round; no App created.
Tests not re-run by this session: node/playwright suites are on serverless hold (REQ-1471); coordinator to cite GitHub CI for dev. Lines added/removed: src 0/0, tests 0/0.
D-33: nothing created (no App, job, alert, dashboard or Genie space).

DONE 8f968d1ec
