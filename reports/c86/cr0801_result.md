REQ-0801 NO-CODE-PATH: the row is a question Amr asked on 2026-12-12 ("why do you need me for it, why can you not run it yourself"), already answered and recorded DONE in app/docs/requirements/ledger.md line 1112 (kind feature, "not in RC2 scope"). The Inspire app has no code path for it: the answer concerns coordinator behaviour (agents run every step, only destructive steps and messages to other people go to Amr), which lives in the global agent rules, not in this repo.
Searched origin/dev (febd13410): git log --grep REQ-0801 finds no commit. The only near match, 66df94dca (REQ-801, 2026-12-07), is an older, unrelated id about launch refusal and failed App options.
No product change, so no fail-first test applies, no notebook regeneration and no UI build. noCompanyNames.test.js passes on the unchanged tree. No Apps, jobs, alerts, dashboards or Genie spaces created. Not walked (nothing to walk).
APP none (no code commit)
DONE febd13410
