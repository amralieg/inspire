REQ-179 NOT-WALKABLE scratch/c98_h179 at origin/dev 85941850f: row is a one-time integration recovery of the agent notebook (no UI surface), so no App was installed and nothing needs deleting (D-33).
REQ-179 already satisfied on origin/dev: recovery commit a2195c659 and merge train A 9e9873b69 (names REQ-179) are both ancestors of origin/dev 85941850f. No code change, so no fail-first test applies.
REQ-179 gates on origin/dev 85941850f: noCompanyNames.test.js 11/11 pass; cmp app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb identical; bundle-agent-notebook.mjs leaves git status clean.
Not verified: the Python behavioral suite (the row's 86 failures fixed through P1-P6) was not run here; coordinator serverless CI is the proof. Recovery commit 7e621d876 is not an object in the mirror, so the per-merge line-presence check cannot be replayed. Prior builder q179n reached the same finding (d7050ba16).
Recommendation: close REQ-179 on the serverless CI result for dev.
DONE c312a5985
