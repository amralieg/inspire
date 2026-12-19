MERGEABLE 323bb0a1d (git merge-tree against origin/dev e0aa876eb: no conflict). One conflict resolved: app/scripts/live_walk/test/walkRoutes.test.mjs, both new tests kept (REQ-263 /i dialog test, REQ-485 results-route test); no assertion edited.
Regenerated: embed.py write (app_shell.b64 already current), gen_notebooks.py write, bundle-agent-notebook.mjs; both notebook copies cmp-identical, 5859798 B each (under 6,000,000), all code cells ast.parse-clean.
TEST noCompanyNames.test.js + c47pin_req276.test.js + walkRoutes.test.mjs (one run): 264 tests, 261 pass, 3 fail: walk095, walk350, walk514 "a static hash route resolves to an app page" (route /#/ not resolved). Walker files and the failing test are identical to origin/dev, so these 3 fail on dev too (walk095/walk350 were already recorded as failing on origin in hb03r9; walk514 is new on dev); not touched. The REQ-263 and REQ-485 tests pass.
No App, job, alert, dashboard or Genie space created (D-33).
DONE 323bb0a1d
