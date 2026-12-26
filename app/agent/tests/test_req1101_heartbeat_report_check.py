import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import heartbeat_report_check  # noqa: E402


def test_report_missing_evidence_flagged_and_full_report_kept():
    rs = [{"name": "a", "kind": "DONE", "sha": "s", "ci": "1"}, {"name": "b", "kind": "DONE", "sha": "s"}, {"name": "c", "kind": "MEASURED", "n": 23}]
    assert heartbeat_report_check.bad_reports(rs) == ["b: DONE without sha and CI id", "c: MEASURED without n, median and p90"]
