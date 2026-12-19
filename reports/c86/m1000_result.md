REQ-1000 is a coordination directive (Governor strike 16, 2026-12-14 15:45Z): close the walk800b runs and assign an Opus builder to REQ-800 and REQ-608 R03 by 17:00Z. It has no product behaviour to fix or walk, and the deadline passed on 14 Dec.
It is superseded by REQ-800 (ledger row 1796, feature, still owned there) and REQ-608 (row 993, DONE). On origin/dev, the REQ-800 lifecycle-walk work is tracked under later commits (9ca7ca42e, d6a21b765, dc078ace0, 88d46105d). `git log origin/dev --grep REQ-1000` finds no earlier attempts.
No App, job, alert, dashboard or Genie space was created (D-33: nothing to delete). No code changed, so there is no test to add and the live walk does not apply.
REQ-1000 DUPLICATE scratch/c98_m1000 80ffe7d91 superseded by REQ-800 and REQ-608, a process directive with no UI behaviour (NOT-WALKABLE)
DONE c5f515232
