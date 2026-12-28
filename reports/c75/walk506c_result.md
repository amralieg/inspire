# walk506c (REQ-0851, REQ-506)

Root cause: transient platform start delay, not an installer defect. Install run 98733170992284, task run 951012821996599 failed with
`RuntimeError: App compute did not reach ACTIVE after 5 minutes (still STARTING). Start it manually: Compute -> Apps -> inspire-c78-walk506b -> Start, then re-run.`
(raised at inspire_setup.py:1456 in step_create_app_and_find_sp, the designed 30x10s wait; covered by test_setup.py:1357). The new App's compute was ACTIVE when checked afterwards (compute_status ACTIVE).
Retry: same job 243377080505127 (guard_mode offline, v1.6.2-rc.9), run-now on my-gcp -> run 1059231928441493.

WAITING 1059231928441493 once TERMINATED: if SUCCESS, read served asset hash and defaults endpoint for I01, then the Discover walk (separate brief); if "Workload failed", read the task output via databricks jobs get-run-output <task run id> --profile my-gcp -o json
