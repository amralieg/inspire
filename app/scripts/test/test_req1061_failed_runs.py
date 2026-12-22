import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1061_a_failed_run_with_no_cause_and_an_infra_failure_not_moved_are_flagged(tmp_path):
    rows = [["run1", "FAILED", ""], ["run2", "FAILED", "infra", "stay"], ["run3", "FAILED", "infra"], ["run4", "SUCCESS", ""]]
    assert cc.failed_runs_classified(rows) == [("run1", "failure_not_classified"), ("run2", "infra_failure_compares_not_moved"), ("run3", "infra_failure_compares_not_moved")]
    f = tmp_path / "r.tsv"
    f.write_text("run1\tFAILED\t\n")
    assert cc.main(["x", "failed_runs_classified", str(f)]) == 1


def test_REQ1061_test_reds_and_moved_infra_failures_pass(tmp_path):
    assert cc.failed_runs_classified([["run1", "FAILED", "test"], ["run2", "FAILED", "infra", "moved"]]) == []
    f = tmp_path / "r.tsv"
    f.write_text("run1\tFAILED\ttest\n")
    assert cc.main(["x", "failed_runs_classified", str(f)]) == 0
