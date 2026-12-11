TOKEN SPEND RULES (Amr, 8 Dec 2026, verbatim as given to coordinator 51 ~20:30Z). Follow from now on.

WHY: On 8 Dec about 25 sessions ran at once and spent $1,142 in one day. Workstream sessions acted as coordinators, so there were three levels of coordination. Each one re-read 150-300k of context on every wake. Re-reads were half the bill. The budget cap ran out at 17:45Z and the sessions failed mid-work.

1. ONE COORDINATOR PER PROJECT. Only it dispatches, merges, messages other sessions and runs a heartbeat. Workstreams are builder subagents, not new sessions. Builders never dispatch, merge, message peers or run crons; they report once, at the end. Never create a session for work a subagent can do.
2. PARALLELISM. At most 6 builders per coordinator. Start a new one only when one finishes. Never start 10 or more at once.
3. SMALL CONTEXT. Compact at 100k; do not wait for 200k. Keep live state (goal, agents, SHAs, next step) in a state file and read it after a compaction. Never put more than 5 KB of tool output into context: write it to a file and read the slice you need. Never paste diffs, merge logs or peer threads into chat. One task per builder brief.
4. FEWER WAKES. Every wake re-reads the whole context, so each wake costs money. Do not react to each notification on its own: let results land in files and read them on a 30-min heartbeat. Send status and FYI to other sessions only when they must act. Wait with background loops that write to a file. Never poll or sleep-wait inside a turn. One heartbeat cron per coordinator, every 30 min; builders have none.
5. MODELS. Opus coordinates, plans and reviews only. Sonnet builds. Haiku only for read-only lookups under 100k context (above 100k it costs 5x). An Opus builder only after Sonnet failed the same gate twice.
6. BUDGET ON EVERY HEARTBEAT. Put the spend line in each heartbeat reply. If the last hour's spend times 24 is more than the daily budget, start no new builders until the next heartbeat. If the budget cap is near, drain: builders commit and push their WIP, then stop, and the briefs go back in the state file. Never ask to raise the cap.

HEARTBEAT CHECK, every 30 min: builders running (N of 6), coordinator context (compact at 100k), last-hour spend, wakes since the last heartbeat.
