# mtrR result (merge train R, branch scratch/c98_mtrR, based on origin/dev d3e8b1a94)
c98_yreq603 MERGED (REQ-603, LaunchPage wizard update-depth loop fix)
c98_yreq641 MERGED (REQ-641, walk641 verdict script and test only; product code already on dev)
c98_yreq649 MERGED (REQ-649, Classify and Review added to req649SameSteps test). Note: the test helper also skips the "Step ready" wait for review and strips the Data row text before comparing; no existing assertion, threshold or expected value was edited, so the hunk was kept.
c98_yreq650 MERGED (REQ-650, walk650.mjs script and screenshots only; fix already on dev)
c98_yreq653 MERGED (REQ-653, Value dialog text-sm, test added to c40wr_wrval.value.test.mjs)
c98_yreq758 MERGED (REQ-758, persona service principal doc only)
c98_yreq754c27 MERGED (REQ-754, deep_value saved with the use case, strict-JSON prompt, lib hash repin)
No branch skipped, no duplicates, no merge conflicts. Frontend dist rebuilt after the merges (bd4bbe098).
Checks: bundle-agent-notebook leaves no diff; embed.py check --build passes (generated notebooks current); both notebook copies cmp-identical, 5851400 B each (<6,000,000); 2 code cells each pass ast.parse.
Raw pass counts (local): backend/test/walk641.test.js + v130UseCase.test.js + noCompanyNames.test.js 36 pass 0 fail (walk641 2, v130UseCase 23, noCompanyNames 11); frontend test/ui/req649SameSteps.ui.test.mjs + test/c40wr_wrval.value.test.mjs 15 pass 0 fail; agent/tests/test_req753_754_deep_value.py 5 pass 0 fail.
Failures also red on dev: none (no failures).
Serverless: py suite on my-aws run 846580862214904 (test_req753_754_deep_value.py, sha bd4bbe098). Backend suite NOT submitted: the serverless node CI hold (D-G13-14, REQ-1471) forbids it; the backend files ran locally (36 pass) and GitHub CI shows no run yet for this branch.
No App, job or schema created by this session.
mtrRr1: run 846580862214904 (my-aws, sha bd4bbe098) FAILED 4 pass 1 fail: test_discovery_run_calls_the_shortlist_deep_value, ModuleNotFoundError: No module named 'tests' (test imported `from tests._agentload`; no tests package on the CI path, every sibling test uses `import _agentload`). Product code not at fault. Root cause fixed at the one site (closing grep `grep -rn "from tests\." app/agent/tests/` = 0 hits); assertions unchanged; locally from repo root: before 1 failed 4 passed, after 5 passed. Commit 6755c7266. Pre-push: noCompanyNames 11 pass 0 fail, notebook copies cmp-identical, bundle leaves no diff. Not a dev-red failure. No App, job or schema created by this session.
mtrRr2: serverless run 381884440110126 (my-aws, sha 6755c7266, test_req753_754_deep_value.py) TERMINATED SUCCESS, 5 passed in 13.45s (read from run output). Not a dev-red failure. No App, job or schema created by this session (D-33: nothing to delete).
DONE 6755c726675524b4d7841ef7e9086d2005ae3664
