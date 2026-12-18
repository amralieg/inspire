# q29: REQ-029 (ledger row id REQ-029; Genie acts on rows, "fix this" shows option buttons)
REQ-029 PASS 744cdc83a already satisfied on origin/dev, no code change needed. Prior fix: ed205fd30 / 16e0d165e squashed batches, pinned by c1f067f2c (app/agent/tests/unit/c47pin_req029_test.py). Code: offer_actions + propose_action in app/agent/agent/app_shell/server/shell_agent.py (tool at line ~1445, handler tool_propose_action ~2280, prompt line 120); a click saves only after the confirm card. Local run today: c47pin_req029_test.py + v180_agent_action_parity_test.py = 7 passed.
REQ-029 NOT-WALKABLE 744cdc83a the check lives in a generated MVP App's Genie panel, which needs a built MVP App with records; it is not reachable in the installed Inspire UI. I did not install or walk it on my-gcp. The ledger row already records an earlier LIVE-PASS (c38000ab0, "inline Confirm card, 0 open / 2 done"); that SHA is not in my mirror, so I could not verify it. The row stays OPEN in the ledger and is for the coordinator to update.
Created: no Apps, jobs, alerts, dashboards or Genie spaces (D-33: nothing to delete).
Not done: live walk at 1440x900 and 1280x800, no screenshots.
DONE 744cdc83a
