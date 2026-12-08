# c51 live state (read after every compaction). Coordinator 51 = 3155784539724930 (opus-5-5), only Inspire coordinator. Rules: coord47/ws_headers/token_rules.md (INS-AMR-07..12).
## Goal
integration green + deployed on inspire-rc2g-uae, merged to main; every ledger row DONE/BLOCKED. Heartbeat every 30 min (one-shot timer re-armed), five lines + spend line.
## Now (20:35Z)
- Live app: restoring integ33 023122672 (WS-DEPLOYWALK, after early integ34 install 20:13Z). Verify /api/defaults frontendBuild.jsBundle at heartbeat.
- integ34 lane/c47_integ34 eecda3bc5: CI 1106588443016679 364 distinct reds (frontend 267 = test page never fires "load": uiSupport.mjs:334 openUi page.goto timeout). Installer rerun 863256990324713 SUCCESS. Install HELD (D-C51-01). Lists ci_results/integ34_eecda3bc5_*.
- WS sessions DRAINING (drain_c51.md 5093774): each appends `## c51 drain` to coord47/ws/<ws>.md on state/c47-<ws>, then archives itself. FIX 3155784539724960, DEPLOYWALK ...959, CUJ-A ...961, CUJ-B ...962, CUJ-C ...966, PROMPTS ...967, LEDGER ...969.
## Builders (max 6, Sonnet)
| slot | task | branch | started | status |
|---|---|---|---|---|
| b1 | integ34 frontend break | - | 20:38Z | DONE 20:55Z: not code, x86_64 runner shards (23/24 red); aarch64 green |
| b2 | runner x86_64 page-load fix or infra-x86 tagging (sonnet) | inspire-ops state/c51-runner-x86 | 20:57Z | running; /tmp/c51_b2_report.md |
## Queue (next builders, in order)
1. integ34 rerun 625313594171235 (frontend/backend/shell/funit): if aarch64 shards green -> GO install integ34 (builder, DEPLOYWALK scripts install_sha.py on state/c47-deploywalk) + CUJ re-walks.
2. Rebuild queue from the 7 `## c51 drain` sections after the drain.
## Spend
c51 $2.5 at 20:20Z. Daily budget DEFAULT $300 (INS-AMR-12).
