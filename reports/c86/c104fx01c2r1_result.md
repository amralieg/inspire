# c104fx01c2r1 result (continuation of c104fx01c2) (REQ-418, REQ-803, REQ-1389)

Carry-over from c104fx01c2: no backend cause for the Setup sign-in test; it is a load-dependent flake (launchReads.ui.test.mjs:88-93) that also fails on dev under load.
Prior CI run (head e739b6e83, failed overall): frontend browser suite 2/4 (launchReads) = success. Backend node suite = 7 failures; two were REQ-418 tests in personReads.test.js (read-refusal wording and permissions block).
Root cause of those two: the branch carried an older personReads.test.js than its code (branch was 2240 commits behind dev, test expected the old refusal text, code answers with Request Access and GRANT statements). origin/dev passes them (personReads + req418NativeListing 13/13).
Fix: merged origin/dev into the branch (clean merge, no conflicts). The tree now equals dev plus reports/c86 only. No source or test edit; lines added/removed src 0/0, tests 0/0.
Other 5 backend failures (repoRoot x2, goldens x2, removed-tab text) and the leak-check hits come from builder report folders and ledger text on a builder branch; they are the dev-baseline for builder branches, not product defects, and not in scope.
Local after merge: personReads + req418NativeListing + spIdentity 21/21 pass.

REQ-1389 PENDING GitHub CI of the merged branch: frontend browser suite 2/4 (launchReads) must pass (it passed on the prior run)
REQ-418 PENDING GitHub CI of the merged branch: backend node suite personReads and req418NativeListing must pass (13/13 on dev and 21/21 locally)
WAITING 50477815627 github-ci next: when the run finishes read frontend browser suite 2/4 (launchReads) and backend node suite (personReads, req418NativeListing); if both pass record REQ-1389 and REQ-418 PASS with raw counts; the repoRoot, goldens, removed-tab and leak-check reds are builder-branch baseline, record them as such
