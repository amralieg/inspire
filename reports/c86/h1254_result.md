# h1254 result (REQ-1254)

Row (ledger line 1567 on origin/dev): a status note that an operator script (amr-asks.sh) exited at its first question under a non-interactive shell and was rewritten to take answers as arguments. It names no App behaviour, no product file and no acceptance check.
Earlier attempts: c104w23r1 (commit c90304b66, DONE 33945ee52) recorded "no product surface"; wb11r2, wb11r3 and wb11r4 result files do not mention REQ-1254. No commit on origin/dev changes product code for it.
Closing grep: git grep -n "REQ-1254" origin/dev outside reports returns only the ledger row, so there is no code site to fix and no test to extend.
Created: no App, job, alert, dashboard, Genie space or install (nothing to delete under D-33).

REQ-1254 NOT-WALKABLE origin/dev 32288d39c ledger row is an operator-script status line (amr-asks.sh), not an App behaviour; recommend closing it as not a product item.
DONE 8f34e6d3b
