# g1254 result (REQ-1254)

Row (ledger.md line 1567, High issue, OPEN): a status note that the coordinator's amr-asks.sh script exited at its first question when run under `!` (no keyboard input) and was rewritten to take 6 answers as arguments. It names no App screen, API, installer or agent code, and gives no acceptance check.
Checked: origin/dev cbd61fded. `git log origin/dev --grep REQ-1254` lists only test/result commits (1f48948ac, c90304b66, a3db7cdb7, 33945ee52); none changes product code. A grep of the tree finds REQ-1254 only in the ledger row. The earlier walk (c104w23r1) reached the same verdict on the installed build.
Nothing to fix, so no test written. Nothing installed, so no App, job or schema to clean up (D-33: nothing created).

REQ-1254 NOT-WALKABLE scratch/c98_g1254 cbd61fded no product surface: the row is about the amr-asks.sh coordinator script, which is outside the repo; no code path to fix or test. Suggest the coordinator close the row as not a repo item.
DONE a3f547ae6
