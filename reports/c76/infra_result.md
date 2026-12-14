# REQ-1081 infra result (scratch/c76_infra)

## (a) Root cause of "INTERNAL_ERROR FAILED"
`INTERNAL_ERROR` + `FAILED` is not an infra signal. A serverless run in which any task exits non-zero ends with life_cycle_state INTERNAL_ERROR, result_state FAILED, state_message "Task X failed with message: Workload failed, see run output for details". `get-run-output` of the failed task shows the real cause, which was a red test or a timeout in every sampled run:
- my-uae 266906837567035 task panelheads: `SystemExit: 1`, `e2e rc 1 took 193s` (walk step red, mem 5.7 GB free of 16, load 2.5).
- my-uae 658795982980062 task canvas_s1of2: `SystemExit: 1`, `e2e rc 1 took 254s`.
- my-gcp 567937039557819 task panelheads_c390light: `SystemExit: 1`, `e2e rc 1 took 32s`.
- my-adp 37041658062449 task walk: `walk journey.mjs red rc=1`, `FAIL R04_valuemap laptop/light`.
- my-aws 330765830076638 (semunity-suite g7), also g1/g4/g5 on my-aws and 521263152516484 on my-uae: task pytest_suite TIMEDOUT after 1090 s ("Run timed out", 57 targets, 4 cpus), so the suite shard is too big for the run timeout.
- Counts, last 50 completed runs: my-uae 21 non-success, my-gcp 31, my-adp 10, my-aws 21. All were task-level red tests or timeouts, none a cluster or quota error.
NOT reproduced: the `python_7of16` / `frontend_34of64` runs. No run with a python_NofM task exists on any of the 4 profiles in the last 100 completed runs, and the launcher that creates them (walk_suite.py, coord47) is not in this repo or on this worker. So I cannot say why those red; the coordinator's launcher must be checked by whoever owns it.
Two real launch bugs found and fixed:
1. `app/scripts/deploy-inspire-full.sh` called `release.py build` without the now-required `--tag` (argparse exit 2). Fixed: tag derived from `__AGENT_VERSION__`, overridable by INSPIRE_TAG.
2. A serverless `spark_python_task` that ends with `sys.exit(0)` fails the run (SystemExit in IPython): my-gcp run 960067345355709 had 6 passed and ended INTERNAL_ERROR FAILED. New `app/scripts/ci_pytest_task.py` exits only on non-zero.

## (b) Tests
`app/agent/tests/unit/c76_ci_shard_launch_test.py` (7 tests). On dev: collection error (launcher absent) and the deploy-script test fails with the original script. On this branch: 7 passed.

## 3. Launcher
`app/scripts/ci_shard_launch.py`: round-robin over my-uae/my-gcp/my-adp/my-aws, walks never on my-uae, task-level `max_retries=1`, `retry_on_timeout=false`, `classify()` for red/timeout/infra. Retries are only for runs without a task verdict. Not wired into ci.yml (the serverless suite launcher is outside this repo).

## (c) CI run of this branch on a non-uae profile
my-gcp run 133410297715439: TERMINATED SUCCESS (the 7 tests above via `ci_pytest_task.py`, serverless env v4). Earlier same-task runs 584309280891867 and 960067345355709 failed for the two reasons fixed above (read-only workspace `__pycache__`, `sys.exit(0)`).

## (d) Worker install proof: BLOCKED
Done: `~/release/tools/settings_worker.json` and `README_worker.md` written (outside the repo, worker only). Got further than before: build passed with npm via `npm_config_registry=https://npm-proxy.cloud.databricks.com/` (registry.npmjs.org is firewalled), assets rebuilt with `INSPIRE_ASSETS_PYPI=https://pypi-proxy.cloud.databricks.com build_assets.py --profile my-gcp` into `~/c76work/assets` (c75devapp assets were stale vs dev). Blocked at step 2: `databricks workspace import` of inspire-assets.tar fails, "File size imported is (358174720 bytes), exceeded max size (52428800 bytes)". deploy-inspire-full.sh cannot ship a full assets tar; the release flow uses split parts (`inspire-assets.part01`). Missing piece: a split/volume path for the assets in deploy-inspire-full.sh (product install design, outside my owned files). No scratch App was created.
