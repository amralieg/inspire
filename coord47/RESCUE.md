# How to rescue Inspire work if the coordinator or its sessions stop (budget 403, crash, host loss)

Written by inspire coordinator 47. Kept current by `~/c47/rescue/checkpoint.sh` (a plain shell loop on the Arca host; no model, so it keeps running when every session is stopped on a budget 403).

## Where everything is
1. **Code that was pushed**: inspire branches `lane/c47_*` (one lane per fix/feature), integration candidates `lane/c47_integNN` (newest = current candidate), `int/rc11` (promoted integration), `main` (accepted). List: `git ls-remote https://github.com/amralieg/inspire 'refs/heads/lane/c47_*'`.
2. **Code that was NOT pushed yet** (local commits, uncommitted edits, new files in any worktree on the host): snapshot every 15 min to `rescue/c47/<path_of_worktree>` on the same repo (inspire or inspire-ops). Each snapshot is a commit whose parents are the previous snapshot and the worktree's HEAD; its tree is the exact working tree (ignored files such as node_modules excluded). Recover: `git fetch origin rescue/c47/<name> && git checkout -b recovered FETCH_HEAD` (the tree is the work in progress; `git diff FETCH_HEAD^2 FETCH_HEAD` shows the unpushed change against the branch it came from).
3. **Coordinator state**: inspire-ops branch `state/coord47` (`coord47/ledger.md` = single work ledger, `coord47/state.md` = timestamped log, `coord47/PROMPT.md` = Amr's prompt, `coord47/ws_headers/` = every workstream brief, `coord47/ci/` = serverless CI runner, `coord47/heartbeat.py`).
4. **Workstream results**: inspire-ops branches `state/c47-<ws>` (ledger, deploywalk, fix, prompts, cuj-a/b/c, triage), file `coord47/ws/<ws>.md`.
5. **Checkpoint every 15 min**: inspire-ops branch `state/c47-checkpoint`, file `coord47/checkpoint.md`: heartbeat table, every lane and integration branch with SHA, state branches, latest rescue snapshot per worktree, live serverless runs, tail of the coordinator log.
6. **CI and walk results**: my-uae workspace `/Workspace/Users/amr.ali@databricks.com/inspire_ci/c47/results/<sha>_<stamp>/` (per-shard .log and .json); run ids in `coord47/ci/runs.jsonl`.

## To restart after a stop
Start a new coordinator with `coord47/PROMPT.md` plus: "Resume from inspire-ops state/c47-checkpoint coord47/checkpoint.md and state/coord47 coord47/ledger.md; first fold every rescue/c47/* snapshot newer than its lane head into a lane branch." The checkpoint loop itself: `pgrep -f c47/rescue/checkpoint.sh` to see it; `setsid nohup ~/c47/rescue/checkpoint.sh >/dev/null 2>&1 &` to restart it; log `~/c47/rescue/checkpoint.log`.
