"""REQ-1474 (High): the per-merge gate runs on serverless suites, not on one serial runner.

The gate submits py in shards over my-aws/my-uae/my-gcp, never my-adp, fails when any suite fails, and says FAIL for the suites
serverless cannot run (shell, frontend: no npm; aarch64 image vs x86 node) instead of crashing. Guards live with the runner; this file names the row.
"""
from test_serverless_ci import (  # noqa: F401
    test_gate_refuses_my_adp_and_an_empty_profile_list,
    test_gate_with_a_failed_suite_exits_non_zero_and_names_the_run,
    test_gate_with_every_suite_successful_exits_zero_with_one_line_per_suite,
    test_gate_reports_a_github_ci_only_suite_as_that_suites_fail_and_still_runs_the_rest,
    test_gate_submit_failure_is_that_suites_fail_and_the_rest_still_run,
    test_gate_no_wait_prints_the_submitted_runs_and_exits_zero,
    test_gate_rejects_an_unknown_suite,
    test_archive_from_a_subdirectory_still_snapshots_the_whole_tree,
    test_full_python_suite_budget_exceeds_the_measured_72_minutes,
)


def test_must_fail_req1081_gate_spreads_over_every_my_profile_but_the_barred_one():
    from test_serverless_ci import ci
    assert set(ci.GATE_PROFILES) == {"my-uae", "my-aws", "my-gcp"}
    assert not set(ci.GATE_PROFILES) & set(ci.BARRED_PROFILES)
    assert ci.gate_profiles(",".join(ci.GATE_PROFILES)) == list(ci.GATE_PROFILES)
