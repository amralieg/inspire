# mtrX: merge train W refreshed onto current dev

Base: train W tip 0c364f4f8de13df187644db8e49acfbc14fd717e; merged origin/dev 032ed641696f046695e8f8e61b49882140f12958 (no rebase, no force).
Merge commit: 8941a1ffad5f5024799e269482e357c0e6f3ceff (origin/dev is an ancestor).

Conflicts resolved (all generated files, regenerated from sources, no test touched):
- app/inspire_discover.ipynb, app/inspire_generate.ipynb, app/agent/agent/inspire_discover.ipynb, app/agent/agent/inspire_generate.ipynb (lib sha256 pin): rewritten by embed write + gen_notebooks write + bundle-agent-notebook
- app/frontend/dist/index.html and 46 dist/assets rename/rename conflicts: rebuilt with npm run build

Checks: embed check ok, gen_notebooks current, bundle leaves no diff, both notebook copies cmp-identical, ast.parse clean, dbx_inspire_ai_agent.ipynb 5850132 bytes (<6,000,000), noCompanyNames 11/11 pass, merge_notebook_guard exit 0.

CI gate on my-gcp for 8941a1ffa: py shards 182226633955226, 299574993711357, 20800868971078, 481804397260834; backend 578452008507333; shell and frontend are GitHub-CI-only by runner refusal (REQ-1471), not submitted.

WAITING 182226633955226,299574993711357,20800868971078,481804397260834,578452008507333 my-gcp read each run (databricks jobs get-run --profile my-gcp); all TERMINATED SUCCESS then write DONE 8941a1ffad5f5024799e269482e357c0e6f3ceff, red then fix on scratch/c98_mtrX and resubmit
