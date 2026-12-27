import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def test_ttfuc_rerun_runs_through_the_entry():
    runs = [{"run": "a", "state": "SUCCESS", "measured": 300}, {"run": "b", "state": "FAILED"}, {"run": "c", "state": "SUCCESS", "measured": 400}]
    assert C.state_gates({"ttfuc_runs": runs}, 2_000_000_000)["ttfuc_rerun"] == ["REQ-1120 b: failed run has no rerun", "REQ-1120 c: TTFUC 400s is over the 345s baseline"]
    assert C.state_gates({}, 2_000_000_000)["ttfuc_rerun"] == []
