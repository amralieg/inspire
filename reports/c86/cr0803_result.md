# cr0803 (REQ-0803, net-zero size rule becomes soft advisory, DRY instead)

REQ-0803 ALREADY-ON-DEV: not an inspire code row. The rule lives in the rules repo (amralieg/claude), commit 7abe6bd ("rules: DRY replaces the net-zero line budget; line count is advisory only"), touching CLAUDE.md section 4 and agents/builder.md. Confirmed on the remote with the GitHub API: the commit exists, and CLAUDE.md section 4 reads "DRY, not a line budget ... Line count is advisory only: it flags repeated code, never blocks a merge or a feature".
Inspire side, origin/dev febd13410: `git log origin/dev --grep REQ-0803` is empty (nothing to change). Closing grep over the tree (net zero, line budget, loc gate, max lines, fewer lines, line count; *.md, code, tests; ledger excluded) finds no net-zero or line-budget rule or gate in inspire's CLAUDE.md files, scripts or tests. The only hits are layout maxLines in the UI doc generator and net_negative value flags, both unrelated.
No fail-first test added: there is no inspire behaviour to be red on, and a test of another repo's prose would pass before and after. No app or agent change: APP none, notebooks untouched, so the cmp, bundle and size checks do not apply. noCompanyNames not run (no code touched).
Live walk: NOT-WALKED (no UI or agent change). No Apps, jobs, alerts, dashboards or Genie spaces created.
Open item: distribution "everywhere" (Mac, w6/w10/w11, Semunity 12 and 13, Governor, ci1, ci2, vb5) is recorded in the ledger row and was not re-verified here.
DONE b9f1479a2
