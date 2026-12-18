# q786n result (REQ-786)

On dev (22e2b692a): the rule is already in. With more than 100 tables in scope an unsure node is Excluded ("unsure, left out (over 100 tables)"); with 100 or fewer it is kept; tables chosen with Let me choose are never dropped. Code: app/backend/lib/scopeClassify.js (OVER = 100, UNSURE_OUT). UI text: ClassifyTreeStep.jsx line 163. Earlier result: scratch/c98_q786 reports/c86/q786_result.md (DONE 92c9a45ed, same finding). Missing: nothing, so no code change.

REQ-786 PASS (test, on dev 22e2b692a): node --test app/backend/test/c35Classify.test.js gives 6 pass, 0 fail, including "REQ-786: with more than 100 tables an unsure table is Excluded" and "with 100 tables or fewer an unsure table is kept"; noCompanyNames.test.js 17 pass, 0 fail.
REQ-786 1440x900 NOT-WALKABLE no screenshot. Whether a node is "unsure" is a model verdict that the UI cannot force, so a live walk cannot reliably produce the case. The unit tests above are the proof.
REQ-786 1280x800 NOT-WALKABLE same reason; no screenshot.

No App, job, alert, dashboard or Genie space was created, so nothing to delete (D-33). No code changed, so no bundle or notebook check was needed.
DONE 0176fb732
