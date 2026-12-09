# c52 live state (read after every compaction). Coordinator 52 = 1190979589462321 (opus-5-5), only Inspire coordinator since 2026-12-09 05:59Z. Clone ~/c52/ops (state/coord47). Rules: coord47/ws_headers/token_rules.md (INS-AMR-07..13). Builder header: coord47/ws_headers/builder_c52.md.
## Goal
integration green + deployed on inspire-rc2g-uae, merged to main (PROMPT hard limit 1); every ledger row DONE/BLOCKED. Heartbeat every 30 min (one-shot sys_timer_set, re-armed), five lines + spend line, appended to state.md.
## Now (06:05Z)
- LIVE: integ36 3b6f3c27f since 05:43Z (jsBundle index-UT3-Q2xg.js). Walk suite green except docs M0203_view AMBER. Fallback integ35 fa9790650.
- integ37 lane/c47_integ37 e7dfee273e: CI 1031906054162486 (uncollected at handover).
- integ38 queue: lane/c47_i37_fe_wizard_opener_inert 6247d17f6; lane/c47_i37_l6a be92fb0c7; lane/c47_i37_money_half 343ea8e13; + fixes from wave 1.
- Blockers to main: Q12 (Amr), CI reds after integ37.
## Builders (Sonnet, <= 12, waves <= 6)
| slot | task | branch | started | status |
|---|---|---|---|---|
## Spend
c51 final $59.8 (archived). c52 start $0 at 06:00Z. Daily budget $300 (INS-AMR-12).
