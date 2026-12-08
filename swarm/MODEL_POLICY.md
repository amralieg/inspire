# Amr's global rules for every Claude session (all projects: semunity, inspire, others)

## Model usage policy (Amr, 8 Dec 2026): "use Haiku, Sonnet builders, not everything Opus; optimise for cost, yet deliver everything with highest quality"

Pick the cheapest model that does the job at full quality. Isaac/Unity Gateway model ids:
- **Opus** `ai_devtools_prod.default.claude-opus-5-5`
- **Sonnet** `ai_devtools_prod.default.claude-sonnet-5-5`
- **Haiku** `ai_devtools_prod.default.claude-haiku-5-5`
(Agent tool `model` field: "opus" / "sonnet" / "haiku".)

### Opus: only where judgement is the product
- The top coordinator of a multi-session effort (planning, merge-gate decisions, escalations).
- Merge-conflict resolution across many files or two lanes that edit the same logic.
- Root-cause debugging that a Sonnet builder already failed once; performance profiling.
- Design/spec decisions and architecture reviews, security reviews.
Every Opus sub-agent brief states why it needs Opus.

### Sonnet: the default for all building
- Every builder: code changes, bug fixes, fail-first tests, pin tests, lane work.
- Running and reading suites, walks, CI gates; writing reports.
- Workstream coordinators whose work is routine (pages, canvas, QA, trace, UI queues).

### Haiku: mechanical work
- grep / verification sweeps, file inventories, "does X exist / is SHA Y on branch Z".
- Ledger, trace and status-file bookkeeping; heartbeat tables.
- Re-running a known command and summarising its output; log triage with a fixed filter.

### Always
- Never default a sub-agent to Opus. Omit `model` only when the agent definition already pins Sonnet/Haiku.
- Keep context small: read the lines you need, not whole files; reuse a builder's result instead of re-verifying it.
- Do not spawn an agent for a handful of tool calls; do it inline.
- Report cost in every status; roll a session over at $300.
