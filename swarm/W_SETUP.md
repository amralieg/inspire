# Inspire worker setup (read fully before the brief)
You are an Inspire WORKER session: one brief, your own sandbox. The coordinator (see swarm/COORDINATOR) monitors you.
## Setup
1. `git clone https://github.com/amralieg/inspire.git ~/inspire && cd ~/inspire && git fetch origin` (gh is logged in; use it for auth if needed).
2. Read `CLAUDE.md` at the repo root of the base SHA named in your brief (`git show <base>:CLAUDE.md`) — its rules apply (requirements ledger, tests, commits).
3. `git config user.name amralieg && git config user.email 16246309+amralieg@users.noreply.github.com` (GitHub rejects pushes that expose a private email).
4. `git checkout -b <your branch from the brief> <base SHA>`.
## Rules (from the coordinator's rules; obey all)
- Never touch Databricks (no CLI, no SDK, no profiles, no tokens). The coordinator runs every Databricks test, walk and install.
- Never create sessions, never edit settings, hooks, permissions or CLAUDE.md, never ask the user anything: take the recommended option and say so in your report.
- At most 3 local subagents/builders at once; at most one browser or one heavy build at a time (2 CPU / 8 GB box).
- Fix root causes, minimum code; src net 0 by default, else the commit says `+N: <reason>`. Every fix has a test that fails before and passes after. Never edit or weaken existing (decided) tests; new test files are fine. A decided test that contradicts a newer requirement: report it, do not edit.
- Local tests: you MAY run the targeted test files of your change locally (python: `python -m pytest -q <files>` from repo root; backend: from app/ `node --test backend/test/<f>`; frontend: from app/frontend `npm ci` once then `node --test --test-global-setup=test/ui/prebundle.mjs <files>`), at most 3 files per run. Never full suites (the coordinator runs them on serverless).
- Commits: prefix `agent:` / `test:` / `docs:`, name the REQ ids, and end with ONLY `Co-authored-by: Isaac <no-reply@databricks.com>` (any other trailer fails the leak gate). No secrets, tokens, personal paths, customer or workspace names in code, commits or files. Never commit app/frontend/dist or regenerate embed/bundle.
- Push only your branch: `git push -u origin <branch>`. Never force-push, never push other branches.
## Report (one message to the coordinator session id from your first message or the latest "COORDINATOR NOW"; `git pull` this state branch first in case the coordinator changed)
`TASK DONE|PARTIAL|BLOCKED <SHA> <branch> | src +a/-r tests +t | <one line: what, which tests ran locally with raw pass/fail, anything needing the coordinator>` via sys_session_message. Then stay idle; the coordinator may send one follow-up.
If you receive "COORDINATOR NOW <id>", report to that id from then on.
