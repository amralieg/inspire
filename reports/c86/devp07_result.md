# devp07 result (REQ-1454 harvest, origin/dev e32c4d162)
Runs on serverless, `app/scripts/serverless_ci.py --sha e32c4d1626f17b43967e56161967f394d1533fca`.
py suite, my-gcp run 930484724613285 (files: v329_grouping_wins, a10_ports, f20_grouping_repair, rc2_choice_guard, f12_genie_answer, v294_genie_short_answer, req300_permission_reason): final line "67 passed, 1 warning", no failures.
node suites (shell, backend, frontend) could not run on serverless: my-gcp runs 290314695131388 (shell), 1101227255634791 (backend), 681119699353510 (frontend) and my-adp runs 126826231634859 (shell), 510333148492752 (backend) all died before any test with "FileNotFoundError: No such file or directory: 'npm'" (shell, frontend) and "OSError: [Errno 8] Exec format error: 'node'" (backend). The runner's shutil.which("node") finds a node that cannot execute and there is no npm. Not a row failure; a runner gap (no row-specific fix made).

REQ-288 NOT-PROVABLE my-gcp 290314695131388 / my-adp 126826231634859 shell suite (entityMatching, rc2_write_gate, rc2_work_drawer_undo, undoLabel) died on missing npm; screen row, walk at final build
REQ-300 NOT-PROVABLE py req300_permission_reason in my-gcp 930484724613285 passed; screen tests (permissionDialog shell, permissionWhyText backend, frontend ui) died on npm/node, runs 290314695131388 1101227255634791 681119699353510; walk at final build
REQ-329 PASS my-gcp 930484724613285 py: v329_grouping_wins + a10_ports in a 67 passed, 0 failed run, origin/dev e32c4d162
REQ-330 NOT-PROVABLE py f12_genie_answer + v294_genie_short_answer passed in my-gcp 930484724613285; screen tests (genieAnswerView, words shell) died on npm, 290314695131388; walk at final build
REQ-331 PASS my-gcp 930484724613285 py: f20_grouping_repair + rc2_choice_guard in a 67 passed, 0 failed run, origin/dev e32c4d162
No Apps, schemas, jobs or folders created beyond the four-plus-two CI runs (D-33: nothing to delete).
BLOCKED node suites cannot run on serverless (npm missing, node exec format error) for REQ-288 REQ-300 REQ-330; REQ-329 REQ-331 PASS
