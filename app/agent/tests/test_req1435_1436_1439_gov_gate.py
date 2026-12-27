import importlib.util
import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C
import gov_gates as G
import relay_check as rc


def test_req1435_walk_held_until_blocking_runs_end():
    assert G.walk_gate(["b2", "b1"]) == {"run": False, "waiting_on": ["b1", "b2"], "cleanup_after": True}
    assert G.walk_gate([])["run"] is True


def test_req1436_stray_runs():
    assert G.stray_runs(["a", "b"], ["a"]) == ["b"]
    assert G.stray_runs(["a"], ["a"]) == []


def test_req1439_release_walks():
    needs = {"w1": ["b1"], "w2": ["b1", "b2"]}
    assert G.release_walks(needs, ["b1"]) == ["w1"]
    assert G.release_walks(needs, []) == []


def test_state_gates_calls_the_walk_rules():
    s = {"walk_starts": [{"name": "w1", "blocking_runs": ["b1"]}], "runs": ["r1", "r9"], "expected_runs": ["r1"],
         "walk_needs": {"w2": ["b1"]}, "ended_runs": ["b1"], "queued_walks": ["w2"]}
    out = " | ".join(C.state_gates(s, 2_000_000_000)["gov_gates"])
    assert "REQ-1435 walk w1" in out and "REQ-1436 stray run r9" in out and "REQ-1439 walk w2" in out
    ok = {"walk_starts": [{"name": "w1", "blocking_runs": []}], "runs": ["r1"], "expected_runs": ["r1"],
          "walk_needs": {"w2": ["b1"]}, "ended_runs": [], "queued_walks": ["w2"]}
    assert C.state_gates(ok, 2_000_000_000)["gov_gates"] == []


def test_relay_rules_flag_reports_missing_lines_and_keep_complete_ones():
    assert rc.check("req1435", "B01 blocked by Discover still in Live Preview") != []
    assert rc.check("req1435", "B01 blocked by Discover; rerun walkchip_build when runs 123456 end; D-33") == []
    assert rc.check("req1436", "stray AI022 build left running") != []
    assert rc.check("req1436", "stray build 123456 cancelled; D-33") == []
    assert rc.check("req1439", "B01b chip answer in generated App") != []
    assert rc.check("req1439", "B01b chip answer after MVP builds 123456 end; D-33 after") == []
