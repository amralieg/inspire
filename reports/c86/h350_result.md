# h350 result: REQ-350 (hide the Agent link in the generated App)
Base: origin/dev 85941850f. No code change needed.

REQ-350 FIXED scratch/c98_h350 85941850f already on dev (644203329, REQ-506 rewrite): the shell has no side rail or Agent nav item (src/App.jsx has no Agent entry; AvatarMenu has none), and a deep link #/<page>/agent is rewritten to Work (OLD_SECTION in src/App.jsx:87). Decided test app/agent/agent/app_shell/web/test/agentHidden.test.mjs covers experiences agentic, both, ui (top bar and avatar menu list no Agent; agentic opens on Work; deep link falls back to Work, 0 page errors). Not run locally (playwright not installed here); node suites are on the serverless hold, so proof is GitHub CI for dev: run 50477664229 on 85941850f was still pending at read time (earlier dev runs were cancelled by newer pushes).
REQ-350 NOT-WALKABLE here: a live walk needs a generated App (install, Discover, Build MVP). The wb23r3 walk (WAITING 524634335073099 on my-aws) already carries REQ-350 in its six rows, so I did not start a duplicate install. Nothing was created on any workspace, so there is nothing to delete (D-33).
Not worked on: the live walk itself (owned by wb23r3), the customer-install journey half of the row.
Lines added/removed: src 0/0, tests 0/0.
DONE 85941850f
