# h204 result (REQ-204)

REQ-204 DUPLICATE 85941850f superseded by REQ-290: the ledger row itself says "REOPENED (WD1: as-is rebuild failed in 6 rounds) -> REQ-290 P87". The as-is reuse fix (rc2/fix-as-is-reuse, e80ada8d6) is on dev and its tests pass (rc2_as_is_reuse_test.py + rc2_rebuild_as_is_test.py: 20 passed locally with sqlglot installed). The remaining as-is failure is the REQ-290 chart-check cause, fixed on scratch/c98_q290n (1cec4f9cf), waiting for merge to dev and its live walk. REQ-204 is closed by the REQ-290 walk. No code change, no App or job created (nothing to delete under D-33).

Not worked on: live walk (REQ-290 owns it), any new fix.

DONE 66980dbfe
