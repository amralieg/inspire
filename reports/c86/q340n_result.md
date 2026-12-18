# q340n: REQ-340 (High)

On dev (86ad7a2fa): the code half is complete. Prior result: origin/scratch/c98_q340 reports/c86/q340_result.md (NOT-WALKABLE, DONE 4a4a8a56a).
Missing: nothing in code. The live billing-row check (system.billing.usage custom_tags per use case) is unproven, and the dashboard half is REQ-757-c27.

REQ-340 PASS (code) dev 86ad7a2fa: tag dbx_inspire_ai_usecase_name = full-name slug on jobs (backend/lib/inspireJobParams.js USE_CASE_NAME_TAG), Genie and notebook jobs (agent/agent/inspire_lib.py:65), App warehouse query_tags (shell_db.py QUERY_USE_CASE_NAME_TAG); ids stay in dbx_inspire_ai_usecase_id; SQL in app/docs/usecase_billing_tags.md. Closing grep of the tag key shows only these sites plus the bundled notebook copies. Test run: backend/test/c24NameTag.test.js 4/4 pass (the Python twin agent/tests/unit/c24_usecase_name_tag_test.py was not run: no pytest on this Arclet).
REQ-340 1440x900 NOT-WALKABLE: no UI surface. The tag is read from billing rows, and the App shows the name from its row (a test asserts no UI decodes the tag). No screenshot exists. Nothing walked.
REQ-340 1280x800 NOT-WALKABLE: same reason.
Evidence instead: the JS test above, the closing grep, and the prior result. No App, job or other asset was created, so D-33 has nothing to delete. Next check: after an installed run, sum custom_tags['dbx_inspire_ai_usecase_name'] in system.billing.usage.

DONE 86ad7a2fa
