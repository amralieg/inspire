# m1084 REQ-1084
REQ-1084 DUPLICATE scratch/c98_m1084 80ffe7d91 REQ-1084 is a coordinator process directive ("never have idle builders, 100% busy"), not product behaviour; no app code, test or UI path exists to change or walk. Same ask as REQ-0808 (Governor relay: "never be idel"), REQ-0820 ("no idle") and REQ-106 (no agent idle or waiting); refined by REQ-1088 (a builder waiting only on a gate run is an idle slot; ack at submit and close). Enforced by the Governor's mission rule and the coordinator-heartbeat skill. git log origin/dev --grep REQ-1084 shows no earlier attempt. No code change, no installs, no App/job/dashboard created (D-33: nothing to delete).
REQ-1084 NOT-WALKABLE no UI behaviour; nothing to test.
DONE 80ffe7d91
