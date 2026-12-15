# merge8 result (ISS-C86-02, REQ-800, REQ-445 R02, REQ-812)

Base: origin/scratch/c86_merge7 (d3793e647, on merge6). Code head: b136104de.
Merged with --no-ff (report files dropped; generated frontend/dist conflicts resolved by rebuilding): fix/c86_fixuninstall445 (71a06ceac), fix/c86_fix800g (5209370a5), fix/c84_fix812d (code commit 241929edc), fix/c86_fixrecords0 (code commit 21031d0f3). Merge order differed from the brief (records0 last) because a first-merge commit attempt failed; no content effect, no overlapping source files.
Regenerated: frontend npm run build (dist committed), embed write (already current), bundle-agent-notebook (empty diff), both notebooks cmp equal, 5,896,755 bytes each (<6,000,000), every code cell ast.parse OK.
Tests: implementRoutes + launchLedger 113/113 pass; noCompanyNames 9/9 pass; c84Fix812dValueMapCrowd + c33Wz2FormulaBar UI 12/12 pass.
Created on workspaces: nothing. Skipped: nothing. Not done (non-goals): walks, full CI.

merge8 PASS code head b136104de on scratch/c86_merge8, full CI left to coordinator
DONE b136104de
