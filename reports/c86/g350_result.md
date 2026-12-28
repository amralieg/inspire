# g350 result: REQ-350 (no Agent link in the generated App nav; Agentic App work stops)
REQ-350 NOT-WALKABLE scratch/c98_g350 8233d896f Already satisfied on origin/dev 8233d896f: REQ-506 (644203329) removed the side rail and Agent page; closing grep "grep -rn AGENT_PAGE_SHOWN app/agent/agent/app_shell/web/src" returns 0 hits, so no site is left to patch. No code change, so no new fail-first test; the existing test is app/agent/agent/app_shell/web/test/agentHidden.test.mjs.
Test re-run here at 8233d896f (npm install, node --test test/agentHidden.test.mjs, headless chromium): 8 of 8 pass (no Agent entry in top bar or avatar menu for agentic, both, ui; #/<page>/agent falls back to Work). Local run, not serverless evidence (serverless cannot run it, REQ-1471; CI hold D-G13-14, so no serverless node run submitted).
Live walk NOT-WALKABLE: needs a generated App from a full Discover + MVP build; q350r3 (run 625452557247344, installed product App only) and q350f5 found none on any profile. No App, job, alert, dashboard or Genie space created; nothing to delete (D-33).
Not worked on: the live walk on a generated App; the customer-install journey half of the row.
Lines added/removed: src 0/0, tests 0/0.
DONE 8233d896f
