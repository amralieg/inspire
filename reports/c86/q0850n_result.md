On dev: ledger row REQ-0850 is a dispatch instruction ("give the 6th slot the next High issue"), not a product behaviour. Earlier result q0850 (scratch/c98_q0850, 2e15632b8) recorded it as a duplicate of REQ-0851. Missing: nothing in code; no UI or acceptance check exists for this row.
REQ-0850 1440x900 BLOCKED-NOT-WALKABLE no screen, route or behaviour to click; no screenshot possible. Proof instead: ledger row on dev c0272a693 is a dispatch note; its only blocker REQ-0851 is DONE on dev ledger (install of v1.6.2-rc.1, smoke walk 8/8 PASS at 1440x900 and 1280x800, scratch/c98_q0851r2 ef1739265). No code change, no test, no App/job/alert/dashboard/Genie space created (nothing to delete).
REQ-0850 1280x800 BLOCKED-NOT-WALKABLE same reason as 1440x900; same evidence.
Recommendation: mark REQ-0850 DONE as duplicate of REQ-0851 (coordinator decision; the ledger on dev is not edited by this builder).
DONE 0dbd37e4d
