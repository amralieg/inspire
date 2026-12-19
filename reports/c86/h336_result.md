# h336 result (REQ-336, Critical issue)
Branch scratch/c98_h336 from origin/dev dc1836acb. No code change: dev already satisfies the row.
Prior attempts read: wb01r3, wb01r4, wb01r5 (all three recorded REQ-336 as a git-history scan, not a UI row); earlier docs commits fafabc6db, f84d8a1ad, 1c3b79c4d on dev.
Checks run on this clone:
- Squash e80ada8d6 (v1.5.3-rc.2, one commit of the final int2 tree) is an ancestor of origin/dev dc1836acb. D-SQUASH holds.
- Lane commits d0a9010fe and 9236567df are not objects in the clone (git cat-file -e fails) and not ancestors of origin/dev, so they were never published.
- origin/rc2/int no longer exists on origin (0 matching remote branches); the named check path is gone, the same finding as wb01r5.
- Customer-name grep of `git log -p origin/dev -- app/scripts app/agent/tests/unit/ledger_leak_gate_test.py`: NOT proven here. The real name list (INSPIRE_LEDGER_PRIVATE_NAMES / LEAK_SCAN_PY repo secret) is not on this machine; no successful dev CI run was readable via the API (latest dev run 50475910528 had no completed job data). The coordinator's GitHub CI leak-scan on dev is the proof of that last clause.
D-33: nothing created (no App, job, schema or workspace folder); no install or serverless run submitted.
REQ-336 NOT-WALKABLE scratch/c98_h336 dc1836acb git-history row; structural clauses verified, customer-name clause waits on the CI leak scan (secret list unavailable locally)
DONE 390e8932a
