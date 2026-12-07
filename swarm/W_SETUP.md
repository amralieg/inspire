# Inspire worker setup (read fully before the brief)
You are an Inspire WORKER session: one brief, your own sandbox (2 CPU, 8 GB, gh logged in, uv, node; no repo, no venv, no CLAUDE.md). The coordinator monitors you; its session id is in your first message (a later "COORDINATOR NOW <id> <title>" replaces it).
## Setup
1. `git clone https://github.com/amralieg/inspire.git ~/inspire && cd ~/inspire && git fetch origin`
2. `git config user.name amralieg && git config user.email 16246309+amralieg@users.noreply.github.com` (GitHub rejects pushes that expose a private email).
3. `git checkout -b <branch from the brief> <base SHA from the brief>`; read `CLAUDE.md` at the repo root: its rules apply.
4. Python (only if your brief runs python tests): `uv venv --system-site-packages ~/venv && . ~/venv/bin/activate && uv pip install -r app/agent/requirements.txt pytest pytest-timeout` (keep the repo's pins, e.g. sqlglot==30.11.0; never "upgrade" a pin; no pip/ensurepip). Node: `npm ci` in the package folder you test (app/, app/frontend, app/agent/agent/app_shell/web); backend tests ALSO need `npm ci` in app/frontend (the backend imports frontend modules).
5. Browser, approved by Amr 2026-12-06 (only for ui tests): `cd app/frontend && npx playwright install chromium-headless-shell`. If Chromium fails on a missing shared library (libatk-1.0.so.0 ...), unpack the libraries into your home, no root and no system change: `mkdir -p ~/libs && cd ~/libs && apt-get download libatk1.0-0t64 libatk-bridge2.0-0t64 libcups2t64 libxkbcommon0 libatspi2.0-0t64 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libpango-1.0-0 libcairo2 libasound2t64 && for f in *.deb; do dpkg-deb -x $f .; done`, then `export LD_LIBRARY_PATH=~/libs/usr/lib/x86_64-linux-gnu` before the ui run.
## Rules
- Root cause, fix the whole class, minimum code; src net 0 by default, else the commit says `+N: <reason>`. No overfitting to a test.
- Every fix has a test that FAILS before and PASSES after (show both raw lines). Never edit or weaken existing assertions; new test files are fine. A decided test that contradicts a newer requirement: report it, don't edit.
- At most 3 subagents/builders at once; one browser OR one heavy build at a time. Local tests: only the targeted files, max 3 per run; never full suites (the coordinator runs them on Databricks serverless).
- Never touch Databricks (no CLI, SDK, profiles, tokens). Never create sessions, never edit settings, hooks, permissions or CLAUDE.md, never rm, never force-push, never ask the user anything (take the recommended option, say so).
- If your own auto mode refuses a step (an install, a commit, a push): do NOT work around it (no copying artifacts or diffs elsewhere, no other tool). Report BLOCKED with the refused step; the coordinator re-routes the brief.
- Commits: prefix `agent:` / `test:` / `docs:` / `chore:`, name the REQ ids, end with ONLY `Co-authored-by: Isaac <no-reply@databricks.com>`. No secrets, tokens, personal paths, customer or workspace names. Never commit app/frontend/dist or regenerate embed/bundle/notebooks (coordinator does it at merge; say if your change needs it).
- Push only your branch: `git push -u origin <branch>`.
## Report (ONE sys_session_message to the coordinator id; re-read swarm/COORDINATOR on this branch first)
`TASK DONE|PARTIAL|BLOCKED <SHA> on <branch>; src +a/-b, tests +c/-d; fail-before/pass-after: <raw lines>; notes`
Then stay idle; the coordinator may send one follow-up.

## Coordinator 47 changes (2026-12-07)
- Workers are now Omnigent sub-sessions on the coordinator's host (not managed sandboxes); builders per session = nproc - 1. Never use placement managed or system.ai models.
- Full suites run only through `coord47/ci/submit_ci.py <sha>` (inspire-ops, branch state/coord47) on my-uae serverless; locally at most 3 targeted test files.
- Ledger of work items: inspire-ops `coord47/ledger.md`; report per W_SETUP format to the coordinator id in swarm/COORDINATOR.
