DRAIN ORDER FROM COORDINATOR 51 (2026-12-08 ~20:30Z). Amr's TOKEN SPEND RULES (coord47/ws_headers/token_rules.md): ONE coordinator per project; workstreams are builder subagents of the coordinator, not sessions. This session must drain and stop now.

1. Start NO new builder, sub-session, CI run or walk from now on.
2. Builders already running: tell each to commit its work (WIP commit if unfinished) on its own lane/results branch and push within 15 minutes, then stop. Never git stash. Wait out dbgit "retry in Ns".
3. Serverless runs you already submitted may finish; do not cancel them. Write their run ids down (step 4) so the coordinator collects the verdicts.
4. Append a section `## c51 drain <HH:MMZ>` to your ws file (coord47/ws/<ws>.md on your results branch state/c47-<ws>), at most 40 lines: one row per open item: `Id | one-line brief (goal + acceptance) | branch | SHA | status | next step | run ids pending`. Nothing else. Push it; verify with one fetch.
5. Then archive yourself: sys_session_update session_id=<your own id> archived=true. Do NOT message coordinator 51 (it reads your ws file on its 30-min heartbeat). Exception: if something cannot be pushed, send one line to 3155784539724930 saying what and where, then archive.
