import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_done_with_a_sha_on_the_remote_passes():
    assert g.done_report_violations([{"id": "f1dec", "state": "DONE", "sha": "f51f0f430"}], ["f51f0f430a1b2c"]) == []


def test_done_without_a_sha_or_with_one_missing_from_the_remote_is_flagged():
    reports = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "DONE", "sha": "deadbee"}, {"id": "c", "state": "BUILDING"}]
    assert g.done_report_violations(reports, ["f51f0f430"]) == ["a: DONE with no SHA", "b: DONE SHA deadbee not on the remote"]
