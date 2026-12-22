import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1139_r01_launch_walk_and_a_job_log_ttfuc_within_345_are_required(tmp_path):
    rows = [["R01", "1440x900", "PASS"], ["R01", "1280x800", "PASS"], ["launch_walk", "any", "PASS"]]
    assert cc.walk_REQ1139(rows) == [("ttfuc_seconds", "ttfuc_not_read_from_job_log")]
    assert cc.walk_REQ1139(rows + [["ttfuc_seconds", "job_log", "400"]]) == [("ttfuc_seconds", "ttfuc_400_over_345")]
    f = tmp_path / "r.tsv"
    f.write_text("R01\t1440x900\tPASS\n")
    assert cc.main(["x", "walk_REQ1139", str(f)]) == 1


def test_REQ1139_everything_walked_and_ttfuc_at_or_under_345_passes(tmp_path):
    rows = [["R01", v, "PASS"] for v in cc.BOTH] + [["launch_walk", "any", "PASS"], ["ttfuc_seconds", "job_log", "345"]]
    assert cc.walk_REQ1139(rows) == []
    f = tmp_path / "r.tsv"
    f.write_text("".join("\t".join(r) + "\n" for r in rows))
    assert cc.main(["x", "walk_REQ1139", str(f)]) == 0
