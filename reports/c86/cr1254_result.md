# cr1254 result (REQ-1254)

REQ-1254 NOT-IN-REPO: the row concerns the operator escalation script amr-asks.sh (exited at its first interactive question under `!`; ledger says it was rewritten to take 6 answers as arguments). `git log origin/dev --grep REQ-1254` matches only 4 walk-result commits that list the id among other rows (33945ee52, a3db7cdb7, c90304b66, 1f48948ac); `git ls-tree -r origin/dev` has no amr-asks file; the only in-repo mention is the ledger row (app/docs/requirements/ledger.md:1558). The script is not on this Arclet either (`find ~ -maxdepth 3 -name 'amr-asks*'` empty).
No product code path exists to reproduce, fix or cover with a fail-first test, and I did not invent one. No APP commit. No App, job or alert created (D-33: nothing to delete). Not walked.
Needed from the coordinator: the script's location (it lives beside the coordinator state file, outside this repo) to verify the argument-based rewrite, or close the row as a process fix rather than an Inspire app row.

BLOCKED REQ-1254 has no code in amralieg/inspire (script amr-asks.sh is outside the repo and absent from origin/dev); nothing to fix or test here
