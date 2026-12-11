# inspire-ops (private)

Coordinator state for the Inspire App and agent, handed to a cloud agent on 2026-11-13. Nothing here is needed on a local machine; everything a new coordinator needs is in this repo or in `amralieg/inspire`.

Start here: `handover/STARTER_PROMPT.md`, then `handover/HANDOVER_CLOUD.md`.

| Folder | What |
|---|---|
| handover/ | STARTER_PROMPT.md, HANDOVER_CLOUD.md (cloud-ready), HANDOVER_2026-11-13.md (original, written for the Mac, keep for detail) |
| ledger/ | requirements_ledger.md (REQ-001 to REQ-155, the single list of asks and their state), inbox.jsonl (every prompt Amr typed, with timestamps), heartbeat_counts.py, log_prompt.py |
| rules/ | CLAUDE_global.md (Amr's global rules), CLAUDE_inspire_repo.md (the repo's local-only CLAUDE.md: never commit it to amralieg/inspire, it is public) |
| memory/ | MEMORY.md and the memory files |
| release/tools/ | leak_scan.py, local_check.py, net_wait.py, net_watch.py, settings_*.json (install settings per release; settings_v153rc0.json is the latest pattern) |
| release/notes/ | release_notes_v153rc1.md (rc.1, validation table to fill), release_rc1_plan.md (exact command list), earlier notes, landings.log, rc11_lanes.md |
| slots/ | the Mac's test slot and push wrappers (ui_slot.sh, py_slot.sh, push_slot.sh), lane_rules.txt: reference only |
| kwalk/ | live-walk scripts (Playwright, lib.mjs, rc1_w2_walk.mjs, rc1_w1_probe.mjs) and walk notes (rc10_customer_rehearsal.md, build_timings.md) |

This repo is private because it names internal workspaces, people and customers. Never copy its contents into `amralieg/inspire` (public).

## Placeholders

A commit hook on Amr's Mac blocks real emails, workspace hosts and Mac paths, so this repo uses placeholders. Get the real values from Amr (they are in the starter prompt he pastes) or from your own authenticated tools:

| Placeholder | Meaning |
|---|---|
| `<MY_UAE_HOST>` | the my-uae workspace URL (Azure Databricks workspace id 3642885996758754); `databricks current-user me` and `databricks auth describe` confirm it once you are authenticated |
| `<AMR_EMAIL>` | Amr's Databricks login (`databricks current-user me` returns it); used in workspace paths such as `/Workspace/Users/<AMR_EMAIL>/inspire_output` |
| `<ISAAC_NOREPLY>` | the address in the `Co-authored-by: Isaac <...>` line your harness gives for commits |
| `<EMPLOYEE_EMAIL>` | another person's email; ask Amr if you need it |
| `<DATABRICKS_HOST>`, `<LOGFOOD_URL>` | other workspace URLs; ask Amr |
| `<MAC_HOME>` | Amr's Mac home folder; Mac-only paths, not available to you |

The inbox (`ledger/inbox.jsonl`) holds only what Amr typed in Inspire sessions; agent reports, notifications and other projects were removed.

## tools/install
`install_sha.py <sha> --app <scratch-app> --assets-tar build` installs an Inspire SHA on a scratch app (scratch apps only; needs build_release.*, install_guard.py alongside).
