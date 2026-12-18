# q269rb (REQ-269 rebase onto dev)
Conflicts: none reported by git on this dev tip (merge of the REQ-269 branch was automatic); the embedded shell was still regenerated, not trusted.
Resolution: merged the REQ-269 branch; kept dev's inspire_lib.py plus the one-line asset pin change; app/inspire_lib.py identical to the agent copy (cmp). Dropped the branch's reports/ file.
Regenerated: embed write then check (current), gen_notebooks write, bundle script (both notebook copies identical, parse, 5.87 MB), thin-notebook pins current.
Tests: req269_genie_sample_scope_test.py + p49_genie_scope_test.py: 10 passed; noCompanyNames: 11 pass, 0 fail.
Lines vs dev (incl. generated): +47 -19; source and tests: +39 -11 (shell_agent.py +23 -10, test +15 -0, inspire_lib pin 1/1 x2).
REQ-269 PASS merged commit a9b89a1dc (test evidence only; no live walk)
DONE a9b89a1dc
