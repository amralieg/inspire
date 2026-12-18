# q269rb2 (REQ-269 rebase onto current dev)

Ported: the count answered from the page context (no Genie call) now ends with the first-run sample line when the scope is a sample (shell_agent.py: COUNT_ASK, sample_line, counted_line and finish_text take question and scope; the answer path looks up the genie scope). Generated files were regenerated, not merged: embed write then check, gen_notebooks write then check, bundle-agent-notebook. The asset pin in inspire_lib.py changed only through that regeneration.

- REQ-269 PASS: req269_genie_sample_scope_test.py 6 passed (3 of them fail on dev source without the change); p49_genie_scope_test.py 4 passed. Run together: 10 passed.
- Notebook checks PASS: both copies identical (cmp), 5,869,782 bytes each (under 6,000,000), every code cell parses with ast.parse; bundle leaves no diff; embed check passes; noCompanyNames 11 passed.
- Lines: src +23 -10, tests +15 -0 (generated files excluded).
- Not done: no live walk (not requested by this task).
DONE ca5dd29f4
