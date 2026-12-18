REQ-253 PASS merged c19d0fe56; inspire_lib.py conflict was only the generated asset-pin line, resolved to dev plus regenerated; app_shell pin now cc85f4a5a2ed (the fix's pin). Merge commit 123c20744.
REQ-251 PASS merged 12ccf5578; inspire_lib.py kept dev's size cut and the fix's _GENIE_ALLOWED_ALT_RE plus the range-alternative branch; both lib copies identical. Merge commit 94fd0aaf3767244dfd7a7de0376efeb09b5aa20f.
Regeneration: embed.py write, embed.py write --notebook, gen_notebooks.py write, bundle-agent-notebook.mjs; no generated file hand-edited. Both notebook copies cmp-identical, every code cell ast.parse OK, agent notebook 5,870,585 bytes (under 5,900,000).
Tests: p73_placeholder_default_test.py + v198_notebook_assets_out_test.py + v169_one_redaction_test.py: 73 passed, 0 failed (one pytest run). noCompanyNames.test.js passed; bundle script leaves no diff.
No install, walk or workspace asset created. Not done: full CI (coordinator runs it on serverless).
DONE 94fd0aaf3767244dfd7a7de0376efeb09b5aa20f
