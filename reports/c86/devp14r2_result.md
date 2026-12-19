# devp14r2 result (REQ-1454 harvest), base origin/scratch/c98_devp14r1, serverless
Root cause of the two failed reruns: serverless has no node/npm (REQ-1471), so the runner switches the frontend and backend suites to the python shard, which matches none of the node test files and raises "RuntimeError: no test files selected" (task runs 882287076708476, 122711475960076, 386722122301612, 610567893002724). Infrastructure limit, not a product failure; no resubmit (same limit on every my-* profile; REQ-1471 on dev b27a6ed39 now refuses npm suites with a clear message).
Carried from devp14r1: py run 810742261560946 (my-adp) SUCCESS 35 passed, 0 failed (test_d_c90_03_foreign_page_tables, r45_shared_app_page, v166_app_shell_boundary).
REQ-605 NOT-PROVABLE frontend run 137548372516337 (my-aws) FAILED "no test files selected", node absent on serverless; needs a node-capable runner
REQ-607 NOT-PROVABLE frontend run 137548372516337 (my-aws) FAILED "no test files selected", node absent on serverless; needs a node-capable runner
REQ-609 NOT-PROVABLE frontend run 137548372516337 (my-aws) FAILED "no test files selected"; screen row, walk at final build
REQ-649 NOT-PROVABLE frontend 137548372516337 and backend 737352575805374 (my-aws) both FAILED "no test files selected", node absent
REQ-E2E-01 NOT-PROVABLE py run 810742261560946 passed 35/0 but backend run 737352575805374 (my-aws) FAILED "no test files selected", node absent
D-33: no App, job, schema or folder created by this session; nothing to delete.
DONE c6fba33d3
