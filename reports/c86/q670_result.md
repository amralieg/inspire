# q670 result

REQ-670 FIXED 9510676c2 already on origin/dev: f13f73c84 removes "Filter rows by column" and its value pickers from the Implement data step (ImplementWizard.jsx, src -61); fail-first tests cc249ead8 (frontend/test/ui/implementFilters.ui.test.mjs, buttonDraft.ui.test.mjs) and dcc0291cf are on dev. Closing grep of app/frontend/src for "Filter rows by column": no UI site left (only unrelated tableScope/implementWizard row-filter policy helpers). The branch has no code change.
REQ-670 NOT-WALKABLE the Implement data step opens only from a built MVP use case (Build custom) in a discovered session; a fresh scratch App has none, so a live walk needs a full discovery and MVP build. No screenshots taken.
Local re-run of the two UI test files: NOT PROVEN. The run exited 7 (backend dependency missing, "Cannot find module express" on the first attempt; the rerun after backend npm ci was not confirmed before the stop order). Prove on GitHub CI for dev; not cited here.
Install check: dry-run build v1.6.2-rc.6 from 9510676c2 installed on my-aws, installer run 956955429963890 SUCCESS, App https://inspire-c98-q670-7474654331476930.aws.databricksapps.com RUNNING.
D-33 NOT DONE: scratch App inspire-c98-q670 and schema amr_ali_cat.c98_q670_inst (if created) still exist on my-aws; stop order said do nothing else. Delete both.

DONE 9510676c2
