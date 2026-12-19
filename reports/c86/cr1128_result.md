# cr1128 result (REQ-1128)

REQ-1128 ALREADY-ON-DEV cbd61fded: ledger row SUPERSEDED on origin/dev (docs commit, duplicate of existing rows). The row is a walker wait-state note (walkmvp4 WAITING on a Discover run, asking the coordinator to continue or take over), not a product behaviour. No code site exists, so there is no test to run or add and no code to fix. The behaviour it describes (never wait on a run beyond 5 min, write WAITING and stop) is the REQ-1088 rule; REQ-045/046/047 own the MVP rows.
Closing grep: `git log origin/dev --grep REQ-1128` returns only cbd61fded (docs); earlier builder branches (g1128, h1128, q1128, q1128g7) reached the same conclusion, docs only.
APP: none (no code commit). Notebooks, bundle, frontend untouched, so no regeneration needed.
No Apps, jobs, alerts, dashboards or Genie spaces were created. No serverless run submitted.
DONE 6358dae1a
